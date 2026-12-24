import mongoose from "mongoose";
import { safeEqual } from "../helpers/authHelper.js";
import { Sale } from "../models/saleSchema.Model.js";
import { getSellerBalance } from "../services/ledgerService.js";
import { cancelSale, completeSale, handoverCode, useCodeAttempt } from "../services/saleService.js";

const MAX_PICKUP_AHEAD_MS = 60 * 24 * 60 * 60 * 1000;
const fail = (res, status, message) => res.status(status).json({ success: false, message });

// Never add the handover code here. The seller must get it from the buyer in person.
const sellerView = (sale) => ({
  _id: sale._id,
  buyerName: sale.buyer?.name ?? "Deleted user",
  items: sale.items,
  amount: sale.amount,
  fee: sale.fee,
  sellerAmount: sale.sellerAmount,
  status: sale.status,
  pickup: sale.pickup,
  cancelledBy: sale.cancelledBy,
  createdAt: sale.createdAt,
});

export const buyerView = (sale) => ({
  _id: sale._id,
  sellerName: sale.seller?.name ?? "Deleted user",
  items: sale.items,
  amount: sale.amount,
  status: sale.status,
  pickup: sale.pickup,
  cancelledBy: sale.cancelledBy,
  handoverCode: sale.status === "Awaiting Handover" ? handoverCode(sale._id) : undefined,
});

// Someone else's sale gets the same 404 as one that does not exist.
const findSale = (req, access) =>
  mongoose.isValidObjectId(req.params.id) ? Sale.findOne({ _id: req.params.id, ...access }) : null;

export const getSellerSales = async (req, res) => {
  const seller = req.user._id;
  const [sales, available] = await Promise.all([
    Sale.find({ seller }).sort({ createdAt: -1 }).populate("buyer", "name"),
    getSellerBalance(seller),
  ]);
  const waiting = sales.filter((sale) => sale.status === "Awaiting Handover");
  res.json({
    success: true,
    earnings: { available, held: waiting.reduce((sum, sale) => sum + sale.sellerAmount, 0) },
    sales: sales.map(sellerView),
  });
};

export const setPickup = async (req, res) => {
  const place = typeof req.body?.place === "string" ? req.body.place.trim() : "";
  const at = new Date(typeof req.body?.at === "string" ? req.body.at : NaN);
  if (place.length < 3 || place.length > 120) {
    return fail(res, 400, "Enter a pickup place between 3 and 120 characters");
  }
  const wait = at - Date.now();
  if (!(wait > 0 && wait < MAX_PICKUP_AHEAD_MS)) {
    return fail(res, 400, "Choose a future pickup time within 60 days");
  }

  const sale = await findSale(req, { seller: req.user._id });
  if (!sale) return fail(res, 404, "Sale not found");
  const updated = await Sale.updateOne(
    { _id: sale._id, status: "Awaiting Handover" },
    { pickup: { place, at } }
  );
  if (updated.matchedCount === 0) return fail(res, 409, "This sale is already closed");
  res.json({ success: true, message: "Pickup details sent to the buyer" });
};

export const completeHandover = async (req, res) => {
  const code = typeof req.body?.code === "string" ? req.body.code.trim() : "";
  if (!/^\d{6}$/.test(code)) return fail(res, 400, "Enter the buyer's 6-digit code");

  const sale = await findSale(req, { seller: req.user._id });
  if (!sale) return fail(res, 404, "Sale not found");
  if (sale.status !== "Awaiting Handover") return fail(res, 409, "This sale is already closed");
  if (!(await useCodeAttempt(sale._id))) {
    return fail(res, 429, "Too many wrong codes. Try again after 24 hours.");
  }
  if (!safeEqual(code, handoverCode(sale._id))) return fail(res, 400, "That code is not correct");

  if (!(await completeSale(sale._id))) return fail(res, 409, "This sale is already closed");
  res.json({ success: true, message: "Handover complete. The money is now in your balance." });
};

export const cancelHandover = async (req, res) => {
  const userId = req.user._id;
  const sale = await findSale(req, { $or: [{ seller: userId }, { buyer: userId }] });
  if (!sale) return fail(res, 404, "Sale not found");

  const cancelledBy = sale.buyer.equals(userId) ? "buyer" : "seller";
  if (!(await cancelSale(sale._id, cancelledBy))) return fail(res, 409, "This sale is already closed");
  res.json({ success: true, message: "Sale cancelled. The buyer's refund is due." });
};
