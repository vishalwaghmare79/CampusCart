import mongoose from "mongoose";

// Append-only record of every movement of money, in paise.
// Each document is one event whose lines must add up to zero (double entry).
const LedgerSchema = new mongoose.Schema(
  {
    // Names the event, for example "release:<saleId>". Being unique, it can only happen once.
    key: { type: String, required: true, unique: true, immutable: true },
    type: { type: String, required: true, enum: ["payment", "release", "refund"], immutable: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true, immutable: true },
    sale: { type: mongoose.Schema.Types.ObjectId, ref: "Sale", immutable: true },
    lines: {
      type: [{ _id: false, account: { type: String, required: true }, amount: { type: Number, required: true } }],
      immutable: true,
      validate: {
        validator: (lines) =>
          lines.length >= 2 &&
          lines.every((line) => Number.isSafeInteger(line.amount)) &&
          lines.reduce((sum, line) => sum + line.amount, 0) === 0,
        message: "Ledger lines must be whole paise and add up to zero",
      },
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

LedgerSchema.index({ "lines.account": 1, createdAt: -1 });

export const Ledger = mongoose.model("Ledger", LedgerSchema);
