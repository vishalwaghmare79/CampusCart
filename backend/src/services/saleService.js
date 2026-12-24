import crypto from "crypto";
import mongoose from "mongoose";
import { Order } from "../models/orderSchema.Model.js";
import { Product } from "../models/productSchema.Model.js";
import { Sale } from "../models/saleSchema.Model.js";
import {
  recordFailedOrder,
  recordHeldPayment,
  recordRefundDue,
  recordRelease,
} from "./ledgerService.js";

export const FEE_PERCENT = 5;
export const MAX_CODE_ATTEMPTS = 5;
const CODE_WINDOW_MS = 24 * 60 * 60 * 1000;

class SoldOutError extends Error {}

export const toPaise = (rupees) => Math.round(rupees * 100);

// Status, stock and money change together, or not at all.
const inTransaction = (work) => mongoose.connection.transaction(work);

// Worked out from the sale ID and a server secret, so the code is never stored.
export const handoverCode = (saleId) => {
  const digest = crypto
    .createHmac("sha256", process.env.JWT_SECRET_KEY)
    .update(`handover:${saleId}`)
    .digest();
  return String(digest.readUInt32BE(0) % 1_000_000).padStart(6, "0");
};

const splitBySeller = (order, products) => {
  const groups = new Map();
  for (const { productId, name, price, quantity } of order.items) {
    const seller = String(products.get(String(productId)).createdBy);
    if (!groups.has(seller)) groups.set(seller, []);
    groups.get(seller).push({ productId, name, price, quantity });
  }
  return [...groups].map(([seller, items]) => {
    const amount = items.reduce((sum, item) => sum + toPaise(item.price) * item.quantity, 0);
    const fee = Math.round((amount * FEE_PERCENT) / 100);
    // Starts with the place on the listing. The seller confirms it and adds a time.
    const place = items.map((item) => products.get(String(item.productId)).pickupPoint).find(Boolean);
    return {
      order: order._id,
      buyer: order.user,
      seller,
      items,
      amount,
      fee,
      sellerAmount: amount - fee,
      pickup: { place },
    };
  });
};

// Returns "placed", "sold-out", or "not-pending" when another request already handled the payment.
export const placePaidOrder = async (filter, paymentId) => {
  const pending = { ...filter, status: "Pending Payment" };
  const claim = (status, session) =>
    Order.findOneAndUpdate(pending, { status, paymentId }, { returnDocument: "after", session });

  try {
    return await inTransaction(async (session) => {
      const order = await claim("Order Placed", session);
      if (!order) return "not-pending";

      const products = new Map();
      for (const { productId, quantity } of order.items) {
        const product = await Product.findOneAndUpdate(
          { _id: productId, quantity: { $gte: quantity } },
          { $inc: { quantity: -quantity } },
          { session }
        );
        if (!product) throw new SoldOutError();
        products.set(String(productId), product);
      }

      const sales = await Sale.create(splitBySeller(order, products), { session, ordered: true });
      for (const sale of sales) await recordHeldPayment(sale, session);
      return "placed";
    });
  } catch (error) {
    if (!(error instanceof SoldOutError)) throw error;
  }

  return inTransaction(async (session) => {
    const order = await claim("Refund Due", session);
    if (!order) return "not-pending";
    await recordFailedOrder(order._id, toPaise(order.total), session);
    return "sold-out";
  });
};

// Counts the attempt before checking it, so parallel guesses cannot get past the limit.
export const useCodeAttempt = async (saleId) => {
  const now = new Date();
  await Sale.updateOne(
    { _id: saleId, codeWindowStart: { $lt: new Date(now - CODE_WINDOW_MS) } },
    { codeAttempts: 0, codeWindowStart: now }
  );
  const updated = await Sale.updateOne(
    { _id: saleId, codeAttempts: { $lt: MAX_CODE_ATTEMPTS } },
    { $inc: { codeAttempts: 1 } }
  );
  return updated.modifiedCount === 1;
};

// Both return the updated sale, or null if it was no longer waiting for handover.
export const completeSale = (saleId) =>
  inTransaction(async (session) => {
    const sale = await Sale.findOneAndUpdate(
      { _id: saleId, status: "Awaiting Handover" },
      { status: "Completed", completedAt: new Date() },
      { returnDocument: "after", session }
    );
    if (sale) await recordRelease(sale, session);
    return sale;
  });

export const cancelSale = (saleId, cancelledBy) =>
  inTransaction(async (session) => {
    const sale = await Sale.findOneAndUpdate(
      { _id: saleId, status: "Awaiting Handover" },
      { status: "Cancelled", cancelledAt: new Date(), cancelledBy },
      { returnDocument: "after", session }
    );
    if (!sale) return null;
    for (const { productId, quantity } of sale.items) {
      await Product.updateOne({ _id: productId }, { $inc: { quantity } }, { session });
    }
    await recordRefundDue(sale, session);
    return sale;
  });
