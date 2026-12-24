const Payment = require("../models/Payment");
const Expense = require("../models/Expense");

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const getCommunityFinancialSummary = async (communityId) => {
  const [payments, expenses] = await Promise.all([
    Payment.find({ community: communityId, status: "completed" }).select("amount transactionDate"),
    Expense.find({ community: communityId })
      .populate("createdBy", "name")
      .sort({ date: -1, createdAt: -1 }),
  ]);

  const totalIncome = payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const fundBalance = totalIncome - totalExpenses;

  // Build monthly map keyed by "YYYY-MM"
  const monthMap = new Map();

  const ensureMonth = (d) => {
    const dt = new Date(d || Date.now());
    if (Number.isNaN(dt.getTime())) return null;
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
    if (!monthMap.has(key)) {
      monthMap.set(key, {
        key,
        month: `${MONTH_NAMES[dt.getMonth()]} ${String(dt.getFullYear()).slice(-2)}`,
        income: 0,
        expense: 0,
      });
    }
    return monthMap.get(key);
  };

  for (const p of payments) {
    const entry = ensureMonth(p.transactionDate);
    if (entry) entry.income += Number(p.amount) || 0;
  }

  for (const e of expenses) {
    const entry = ensureMonth(e.date || e.createdAt);
    if (entry) entry.expense += Number(e.amount) || 0;
  }

  const monthlyComparison = Array.from(monthMap.values())
    .sort((a, b) => a.key.localeCompare(b.key))
    .slice(-12)
    .map((m) => ({
      month: m.month,
      income: m.income,
      expense: m.expense,
      net: m.income - m.expense,
    }));

  // Category breakdown
  const catMap = new Map();
  for (const e of expenses) {
    const cat = e.category || "Other";
    catMap.set(cat, (catMap.get(cat) || 0) + (Number(e.amount) || 0));
  }
  const categoryBreakdown = Array.from(catMap.entries())
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);

  return {
    totalIncome,
    totalExpenses,
    fundBalance,
    monthlyComparison,
    categoryBreakdown,
    expenses,
  };
};

module.exports = { getCommunityFinancialSummary };
