import mongoose from "mongoose";

const interactionSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ["webhook", "notification", "ai_insight"],
    default: "webhook",
  },
  message: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
});

const customerSchema = new mongoose.Schema(
  {
    wooCustomerId: { type: Number, sparse: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    firstName: { type: String, default: "" },
    lastName: { type: String, default: "" },
    phone: { type: String, default: "" },
    totalSpent: { type: Number, default: 0 },
    orderCount: { type: Number, default: 0 },
    tier: {
      type: String,
      enum: ["Standard", "Loyal", "VIP"],
      default: "Standard",
    },
    interactions: [interactionSchema],
  },
  { timestamps: true },
);

export const Customer = mongoose.model("Customer", customerSchema);
