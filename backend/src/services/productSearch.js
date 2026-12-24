import mongoose from "mongoose";
import { Product } from "../models/productSchema.Model.js";

const DEFAULT_PAGE_SIZE = 12;
const MAX_PAGE_SIZE = 48;
const MAX_IDS = 50;

const SORTS = {
  newest: { createdAt: -1, _id: -1 },
  low: { price: 1, _id: -1 },
  high: { price: -1, _id: -1 },
};

// Query values can also arrive as arrays or objects, which are ignored.
const text = (value) => (typeof value === "string" ? value.trim().slice(0, 100) : "");

const positiveInt = (value, fallback, max = Number.MAX_SAFE_INTEGER) => {
  const number = Number.parseInt(value, 10);
  return number > 0 ? Math.min(number, max) : fallback;
};

const objectId = (value) =>
  typeof value === "string" && mongoose.isValidObjectId(value) ? new mongoose.Types.ObjectId(value) : null;

// Escaped so user input is matched as plain text, not run as a pattern.
const containing = (value) => ({ $regex: value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" });

// Finds one page of listings. `scope` holds conditions the caller controls, such as the owner.
export const searchProducts = async (query, scope = {}, { withSeller = false } = {}) => {
  const match = { ...scope };

  const words = text(query.q);
  if (words) match.$or = [{ name: containing(words) }, { description: containing(words) }];

  if (query.category) {
    const category = objectId(query.category);
    if (!category) return { products: [], totalProducts: 0, page: 1, totalPages: 1 };
    match.category = category;
  }

  const limit = positiveInt(query.limit, DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);
  const sort = SORTS[text(query.sort)] ?? SORTS.newest;

  const totalProducts = await Product.countDocuments(match);
  const totalPages = Math.max(1, Math.ceil(totalProducts / limit));
  const page = positiveInt(query.page, 1, totalPages);

  const found = await Product.aggregate([
    { $match: match },
    // Sold-out items always come last, whatever the sort order.
    { $addFields: { soldOut: { $lte: ["$quantity", 0] } } },
    { $sort: { soldOut: 1, ...sort } },
    { $skip: (page - 1) * limit },
    { $limit: limit },
    { $project: { name: 1, price: 1, quantity: 1, pickupPoint: 1, category: 1, "image.url": 1, createdBy: 1 } },
  ]);

  const products = await Product.populate(found, [
    { path: "category", select: "name" },
    ...(withSeller ? [{ path: "createdBy", select: "name" }] : []),
  ]);
  return { products, totalProducts, page, totalPages };
};

// Looks up exact listings, so a saved cart can refresh its prices and stock.
export const findProductsByIds = (ids) =>
  Product.find({ _id: { $in: parseIds(ids) } })
    .select("name price quantity image.url")
    .lean();

const parseIds = (ids) => (typeof ids === "string" ? ids.split(",", MAX_IDS).map(objectId).filter(Boolean) : []);
