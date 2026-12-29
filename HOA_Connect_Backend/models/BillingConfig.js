const mongoose = require("mongoose");

const BillingConfigSchema = new mongoose.Schema(
  {
    community: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Community",
      required: true,
      unique: true,
    },
    autoGenerateEnabled: { type: Boolean, default: false },
    title: { type: String, default: "Monthly Maintenance", trim: true },
    billType: {
      type: String,
      enum: ["maintenance", "event", "amenity", "penalty", "other"],
      default: "maintenance",
    },
    amount: { type: Number, required: true, min: 1, default: 2000 },
    lateFee: { type: Number, min: 0, default: 100 },
    generationDay: { type: Number, min: 1, max: 28, default: 1 },
    dueDaysAfterGeneration: { type: Number, min: 1, max: 28, default: 10 },
    sendReminders: { type: Boolean, default: true },
    reminderDaysBeforeDue: { type: Number, min: 1, max: 14, default: 3 },
    lastGeneratedMonth: { type: String, default: "" },
    lastRunAt: { type: Date },
    lastOverdueCheckAt: { type: Date },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("BillingConfig", BillingConfigSchema);
