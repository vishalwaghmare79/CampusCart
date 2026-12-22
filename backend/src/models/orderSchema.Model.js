import mongoose from "mongoose";

const OrderSchema = new mongoose.Schema(
  {
    user: { type: String, required: true, index: true },
    items: [
      {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
        // Name and price at the time of purchase, so later edits do not change old orders.
        name: { type: String },
        price: { type: Number },
        quantity: { type: Number, default: 1 },
      },
    ],
    total: { type: Number, required: true },
    razorpayOrderId: { type: String, unique: true, sparse: true },
    paymentId: { type: String },
    status: {
      type: String,
      default: "Pending Payment",
      enum: [
        "Pending Payment",
        "Order Placed",
        "Processing",
        "Shipped",
        "Delivered",
        "Cancelled",
        "Refund Due",
      ],
    },
  },
  { timestamps: true }
);

export const Order = mongoose.model("Order", OrderSchema);
