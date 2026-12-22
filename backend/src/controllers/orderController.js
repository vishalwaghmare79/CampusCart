import crypto from "crypto";
import mongoose from "mongoose";
import { razorpayInstance } from "../config/razorpay.js";
import { safeEqual } from "../helpers/authHelper.js";
import { Order } from "../models/orderSchema.Model.js";
import { Product } from "../models/productSchema.Model.js";

const MAX_ITEMS = 50;
const fail = (res, status, message) => res.status(status).json({ success: false, message });

// Returns Map(productId -> quantity), or null when the request is malformed.
const parseItems = (items) => {
  if (!Array.isArray(items) || items.length === 0 || items.length > MAX_ITEMS) return null;
  const quantities = new Map();
  for (const item of items) {
    const id = item?.productId;
    const quantity = item?.quantity ?? 1;
    if (typeof id !== "string" || !mongoose.isValidObjectId(id)) return null;
    if (!Number.isInteger(quantity) || quantity < 1) return null;
    quantities.set(id, (quantities.get(id) || 0) + quantity);
  }
  return quantities;
};

export const createOrderController = async (req, res) => {
  const quantities = parseItems(req.body?.items);
  if (!quantities) return fail(res, 400, "Your cart is empty or invalid");

  // Prices come from the database. A price or total sent by the browser is ignored.
  const products = await Product.find({ _id: { $in: [...quantities.keys()] } });
  if (products.length !== quantities.size) return fail(res, 400, "A product is no longer available");

  const items = [];
  let amount = 0;
  for (const product of products) {
    const quantity = quantities.get(product.id);
    if (product.quantity < quantity) return fail(res, 409, `Not enough stock for ${product.name}`);
    items.push({ productId: product._id, name: product.name, price: product.price, quantity });
    amount += Math.round(product.price * 100) * quantity;
  }

  const payment = await razorpayInstance.orders.create({
    amount,
    currency: "INR",
    receipt: crypto.randomBytes(10).toString("hex"),
  });

  await Order.create({
    user: req.user._id,
    items,
    total: amount / 100,
    razorpayOrderId: payment.id,
    status: "Pending Payment",
  });

  res.status(201).json({
    success: true,
    order: { id: payment.id, amount, currency: "INR" },
  });
};

// Takes stock for every item, or puts back what it took and returns false.
const takeStock = async (items) => {
  const taken = [];
  for (const { productId, quantity } of items) {
    const updated = await Product.updateOne(
      { _id: productId, quantity: { $gte: quantity } },
      { $inc: { quantity: -quantity } }
    );
    if (updated.modifiedCount === 0) {
      for (const item of taken) {
        await Product.updateOne({ _id: item.productId }, { $inc: { quantity: item.quantity } });
      }
      return false;
    }
    taken.push({ productId, quantity });
  }
  return true;
};

export const verifyPaymentController = async (req, res) => {
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } =
    req.body ?? {};
  if (![orderId, paymentId, signature].every((value) => typeof value === "string" && value)) {
    return fail(res, 400, "Invalid payment details");
  }

  const expected = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  if (!safeEqual(expected, signature)) return fail(res, 400, "Invalid Payment Signature!");

  const owned = { razorpayOrderId: orderId, user: String(req.user._id) };
  const order = await Order.findOneAndUpdate(
    { ...owned, status: "Pending Payment" },
    { status: "Order Placed", paymentId },
    { returnDocument: "after" }
  );

  if (!order) {
    // A repeated callback must not take stock twice.
    const existing = await Order.findOne(owned);
    if (!existing) return fail(res, 404, "Order not found");
    if (existing.status === "Refund Due") {
      return fail(res, 409, "An item sold out before your payment completed. A refund is due.");
    }
    return res.json({ success: true, message: "Order already placed." });
  }

  if (!(await takeStock(order.items))) {
    order.status = "Refund Due";
    await order.save();
    return fail(res, 409, "An item sold out before your payment completed. A refund is due.");
  }

  res.json({ success: true, message: "Payment successful. Your order has been placed." });
};

export const getOrderController = async (req, res) => {
  const orders = await Order.find({
    user: String(req.user._id),
    status: { $ne: "Pending Payment" },
  }).sort({ createdAt: -1 });

  res.json({ success: true, message: "Orders retrieved successfully", data: orders });
};
