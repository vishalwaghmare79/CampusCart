import mongoose from "mongoose";
import { Category } from "../models/categorySchema.Model.js";
import { Product } from "../models/productSchema.Model.js";
import { User } from "../models/UserSchema.Model.js";

const DEFAULT_PAGE_SIZE = 12;
const MAX_PAGE_SIZE = 48;
const MAX_PAGE = 10_000;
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

// Replaces an ID with the ID and name of what it points to, or null if that is gone.
const withName = (field, model) => [
  {
    $lookup: {
      from: model.collection.name,
      localField: field,
      foreignField: "_id",
      pipeline: [{ $project: { name: 1 } }],
      as: field,
    },
  },
  { $set: { [field]: { $ifNull: [{ $first: `$${field}` }, null] } } },
];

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

  const fetchPage = (page) =>
    Product.aggregate([
      { $match: match },
      // Sold-out items always come last, whatever the sort order.
      { $addFields: { soldOut: { $lte: ["$quantity", 0] } } },
      { $sort: { soldOut: 1, ...sort } },
      { $skip: (page - 1) * limit },
      { $limit: limit },
      { $project: { name: 1, price: 1, quantity: 1, pickupPoint: 1, category: 1, "image.url": 1, createdBy: 1 } },
      ...withName("category", Category),
      ...(withSeller ? withName("createdBy", User) : []),
    ]);

  // Each database trip adds a noticeable wait, so the count and the page are fetched together.
  const requested = positiveInt(query.page, 1, MAX_PAGE);
  const [totalProducts, products] = await Promise.all([Product.countDocuments(match), fetchPage(requested)]);
  const totalPages = Math.max(1, Math.ceil(totalProducts / limit));
  if (requested <= totalPages) return { products, totalProducts, page: requested, totalPages };

  // The page no longer exists, for example after deleting its only item, so show the last one.
  return { products: await fetchPage(totalPages), totalProducts, page: totalPages, totalPages };
};

// Looks up exact listings, so a saved cart can refresh its prices and stock.
export const findProductsByIds = (ids) =>
  Product.find({ _id: { $in: parseIds(ids) } })
    .select("name price quantity image.url")
    .lean();

const parseIds = (ids) => (typeof ids === "string" ? ids.split(",", MAX_IDS).map(objectId).filter(Boolean) : []);
