const Expense = require("../../models/Expense");
const { EXPENSE_CATEGORIES } = require("../../models/Expense");
const { getCommunityFinancialSummary } = require("../../utils/financialSummary");
const fs = require("fs");
const path = require("path");

exports.createExpense = async (req, res) => {
  try {
    const communityId = req.user.community;
    const {
      title,
      category = "Other",
      amount,
      vendor = "",
      invoiceUrl = "",
      notes = "",
      date,
    } = req.body || {};

    if (!communityId) {
      return res.status(400).json({ message: "Admin is not assigned to any community." });
    }

    if (!title || !amount) {
      return res.status(400).json({ message: "Title and amount are required." });
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ message: "Amount must be greater than 0." });
    }

    const uploadedPath = req.file ? `/uploads/expenses/${req.file.filename}` : "";

    const expense = await Expense.create({
      title: String(title).trim(),
      category: EXPENSE_CATEGORIES.includes(category) ? category : "Other",
      amount: numericAmount,
      vendor: String(vendor).trim(),
      invoiceUrl: uploadedPath || String(invoiceUrl).trim(),
      notes: String(notes).trim(),
      date: date ? new Date(date) : new Date(),
      community: communityId,
      createdBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: "Expense recorded successfully.",
      expense,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getExpenses = async (req, res) => {
  try {
    const summary = await getCommunityFinancialSummary(req.user.community);
    res.status(200).json({ success: true, ...summary });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.deleteExpense = async (req, res) => {
  try {
    const expense = await Expense.findOne({
      _id: req.params.id,
      community: req.user.community,
    });

    if (!expense) {
      return res.status(404).json({ success: false, message: "Expense not found." });
    }

    if (expense.invoiceUrl && expense.invoiceUrl.startsWith("/uploads/expenses/")) {
      const targetFile = path.join(
        __dirname,
        "../../uploads/expenses",
        path.basename(expense.invoiceUrl)
      );
      if (fs.existsSync(targetFile)) {
        fs.unlink(targetFile, (err) => {
          if (err) console.error("Expense file delete error:", err);
        });
      }
    }

    await expense.deleteOne();
    res.status(200).json({ success: true, message: "Expense deleted successfully." });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
