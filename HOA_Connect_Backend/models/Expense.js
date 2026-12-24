const mongoose = require("mongoose");

const EXPENSE_CATEGORIES = [
  "Security",
  "Maintenance & Repairs",
  "Utilities",
  "Gardening & Cleaning",
  "Events",
  "Staff Salaries",
  "Other",
];

const ExpenseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    category: {
      type: String,
      enum: EXPENSE_CATEGORIES,
      default: "Other",
    },
    amount: { type: Number, required: true, min: 1 },
    vendor: { type: String, trim: true, maxlength: 120, default: "" },
    invoiceUrl: { type: String, trim: true, default: "" },
    notes: { type: String, trim: true, maxlength: 400, default: "" },
    date: { type: Date, default: Date.now },
    community: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Community",
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Expense", ExpenseSchema);
module.exports.EXPENSE_CATEGORIES = EXPENSE_CATEGORIES;
