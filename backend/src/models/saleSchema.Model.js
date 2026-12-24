import mongoose from "mongoose";

// One buyer payment can cover several sellers. Each seller gets their own sale,
// with its own handover, fee and payout. All amounts are whole paise.
const SaleSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true, index: true },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    items: [
      {
        _id: false,
        productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
        name: { type: String, required: true },
        price: { type: Number, required: true },
        quantity: { type: Number, required: true },
      },
    ],
    amount: { type: Number, required: true },
    fee: { type: Number, required: true },
    sellerAmount: { type: Number, required: true },
    status: {
      type: String,
      enum: ["Awaiting Handover", "Completed", "Cancelled"],
      default: "Awaiting Handover",
    },
    pickup: { place: String, at: Date },
    codeAttempts: { type: Number, default: 0 },
    codeWindowStart: { type: Date, default: Date.now },
    completedAt: Date,
    cancelledAt: Date,
    cancelledBy: { type: String, enum: ["buyer", "seller"] },
  },
  { timestamps: true }
);

SaleSchema.index({ seller: 1, createdAt: -1 });

export const Sale = mongoose.model("Sale", SaleSchema);
