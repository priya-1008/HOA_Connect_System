const mongoose = require("mongoose");

const InvoiceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    billType: {
      type: String,
      enum: ["maintenance", "event", "amenity", "penalty", "other"],
      default: "maintenance",
    },
    amount: { type: Number, required: true, min: 1 },
    lateFee: { type: Number, default: 0, min: 0 },
    dueDate: { type: Date, required: true },
    billingMonth: { type: String, required: true }, // e.g., "2026-12"
    status: {
      type: String,
      enum: ["unpaid", "paid", "overdue"],
      default: "unpaid",
    },
    community: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Community",
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment",
    },
    paidAt: { type: Date },
    lastReminderSentAt: { type: Date },
    reminderCount: { type: Number, default: 0 },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

InvoiceSchema.index({ user: 1, billingMonth: 1, billType: 1 }, { unique: false });

module.exports = mongoose.model("Invoice", InvoiceSchema);
