import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
  {
    wooOrderId: { type: Number, required: true, unique: true },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },
    customerEmail: { type: String, required: true, lowercase: true },
    status: { type: String, required: true },
    total: { type: Number, required: true },
    currency: { type: String, default: "INR" },
    lineItems: [
      {
        name: String,
        quantity: Number,
        total: String,
      },
    ],
  },
  { timestamps: true },
);

export const Order = mongoose.model("Order", orderSchema);
