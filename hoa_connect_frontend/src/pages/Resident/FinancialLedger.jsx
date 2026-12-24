import React, { useEffect, useState, useMemo } from "react";
import { API_BASE_URL } from "../../api/axios";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { ExternalLink, FileText, FileSpreadsheet } from "lucide-react";
import { downloadProtectedReport } from "../../utils/downloadReport";
import HOAHeaderNavbar from "./HOAHeaderNavbar";

const CATEGORIES = [
  "Security",
  "Maintenance & Repairs",
  "Utilities",
  "Gardening & Cleaning",
  "Events",
  "Staff Salaries",
  "Other",
];

const FinancialLedger = () => {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const [summary, setSummary] = useState({
    totalIncome: 0,
    totalExpenses: 0,
    fundBalance: 0,
    monthlyComparison: [],
    categoryBreakdown: [],
    expenses: [],
  });
  const [filterCategory, setFilterCategory] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) return navigate("/login");

    axios
      .get(`${API_BASE_URL}/resident/financial-ledger`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        setSummary({
          totalIncome: res.data?.totalIncome || 0,
          totalExpenses: res.data?.totalExpenses || 0,
          fundBalance: res.data?.fundBalance || 0,
          monthlyComparison: res.data?.monthlyComparison || [],
          categoryBreakdown: res.data?.categoryBreakdown || [],
          expenses: res.data?.expenses || [],
        });
      })
      .catch(() => setError("Could not load community financial ledger."))
      .finally(() => setLoading(false));
  }, [navigate, token]);

  const filteredExpenses = useMemo(() => {
    return summary.expenses.filter((e) => {
      const matchCat = !filterCategory || e.category === filterCategory;
      const q = searchTerm.toLowerCase();
      const matchSearch =
        !q ||
        e.title?.toLowerCase().includes(q) ||
        e.vendor?.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [summary.expenses, filterCategory, searchTerm]);

  const resolveInvoiceHref = (url) => {
    if (!url) return "";
    return url.startsWith("http") ? url : `${API_BASE_URL}${url}`;
  };

  const handleExport = async (format) => {
    setError("");
    setExporting(format);
    try {
      const ext = format === "excel" ? "xlsx" : "pdf";
      await downloadProtectedReport(
        `/resident/financial-ledger/export?format=${format}`,
        `community_financial_statement.${ext}`,
        token
      );
    } catch (err) {
      setError(err.message || "Could not export financial statement.");
    } finally {
      setExporting("");
    }
  };

  return (
    <HOAHeaderNavbar>
      <div className="min-h-full bg-[#f4f7f9] dark:bg-[#0b1220] p-4 sm:p-6 lg:p-8">
        <main className="max-w-7xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Community Financial Transparency
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Monthly income vs. expenses and live community fund balance.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={Boolean(exporting)}
                onClick={() => handleExport("pdf")}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111a2e] text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs sm:text-sm font-semibold shadow-sm transition disabled:opacity-60"
              >
                <FileText className="w-4 h-4 text-red-600 dark:text-red-400" />
                {exporting === "pdf" ? "Exporting PDF..." : "Export PDF"}
              </button>
              <button
                type="button"
                disabled={Boolean(exporting)}
                onClick={() => handleExport("excel")}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0f766e] hover:bg-[#134e4a] text-white text-xs sm:text-sm font-semibold shadow-sm transition disabled:opacity-60"
              >
                <FileSpreadsheet className="w-4 h-4" />
                {exporting === "excel" ? "Exporting Excel..." : "Export Excel"}
              </button>
            </div>
          </div>

          {error && (
            <div className="px-4 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 text-center text-sm font-semibold">
              {error}
            </div>
          )}

          {/* KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Total Dues Collected
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                ₹{summary.totalIncome.toLocaleString()}
              </div>
            </div>

            <div className="bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Total Community Expenses
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-red-600 dark:text-red-400 mt-1">
                ₹{summary.totalExpenses.toLocaleString()}
              </div>
            </div>

            <div className="bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Current Fund Balance
              </div>
              <div
                className={`text-2xl sm:text-3xl font-extrabold mt-1 ${
                  summary.fundBalance >= 0
                    ? "text-[#0f766e] dark:text-teal-300"
                    : "text-red-600 dark:text-red-400"
                }`}
              >
                ₹{summary.fundBalance.toLocaleString()}
              </div>
            </div>
          </div>

          {/* Chart + Category Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <section className="lg:col-span-2 bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-5 sm:p-6">
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mb-4">
                Monthly Income vs. Expense (₹)
              </h3>
              {summary.monthlyComparison.length === 0 ? (
                <div className="h-[240px] flex items-center justify-center text-sm text-slate-400 italic">
                  No financial activity recorded yet.
                </div>
              ) : (
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={summary.monthlyComparison}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#cbd5e1" />
                      <XAxis dataKey="month" tick={{ fill: "#64748b", fontSize: 12 }} />
                      <YAxis tick={{ fill: "#64748b", fontSize: 12 }} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="income" name="Income (₹)" fill="#0f766e" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="expense" name="Expense (₹)" fill="#ef4444" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            <section className="bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-5 sm:p-6">
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mb-4">
                Spending Breakdown
              </h3>
              {summary.categoryBreakdown.length === 0 ? (
                <p className="text-sm text-slate-400 italic">No expenses recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {summary.categoryBreakdown.map((item) => {
                    const pct =
                      summary.totalExpenses > 0
                        ? Math.round((item.total / summary.totalExpenses) * 100)
                        : 0;
                    return (
                      <div key={item.category} className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="text-slate-700 dark:text-slate-200">{item.category}</span>
                          <span className="text-slate-900 dark:text-white">
                            ₹{item.total.toLocaleString()} ({pct}%)
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-[#0f766e] rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* Read-only Expense Ledger Table */}
          <section className="bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-5 sm:p-7">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Community Expenses ({filteredExpenses.length})
              </h3>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  placeholder="Search title or vendor..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-sm outline-none focus:ring-2 focus:ring-[#0f766e]"
                />
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-sm outline-none focus:ring-2 focus:ring-[#0f766e]"
                >
                  <option value="">All Categories</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="min-w-[680px] w-full text-sm">
                <thead>
                  <tr className="bg-[#134e4a] text-white">
                    <th className="p-3.5 text-left font-semibold">Title</th>
                    <th className="p-3.5 text-left font-semibold">Category</th>
                    <th className="p-3.5 text-left font-semibold">Vendor</th>
                    <th className="p-3.5 text-left font-semibold">Amount</th>
                    <th className="p-3.5 text-left font-semibold">Date</th>
                    <th className="p-3.5 text-center font-semibold">Bill / Invoice</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-slate-400 italic">
                        Loading...
                      </td>
                    </tr>
                  ) : filteredExpenses.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-slate-400 italic">
                        No expenses found.
                      </td>
                    </tr>
                  ) : (
                    filteredExpenses.map((exp, idx) => (
                      <tr
                        key={exp._id}
                        className={`transition-colors ${
                          idx % 2 === 0
                            ? "bg-white dark:bg-[#111a2e]"
                            : "bg-slate-50/70 dark:bg-[#17233b]/60"
                        }`}
                      >
                        <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">
                          <div>{exp.title}</div>
                          {exp.notes && (
                            <div className="text-xs font-normal text-slate-500 dark:text-slate-400">
                              {exp.notes}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          {exp.category}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          {exp.vendor || "—"}
                        </td>
                        <td className="px-4 py-3 font-bold text-red-600 dark:text-red-400">
                          ₹{Number(exp.amount).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {exp.date ? new Date(exp.date).toLocaleDateString() : "—"}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {exp.invoiceUrl ? (
                            <a
                              href={resolveInvoiceHref(exp.invoiceUrl)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-[#0f766e] dark:text-teal-300 text-xs font-semibold hover:underline"
                            >
                              View <ExternalLink className="w-3 h-3" />
                            </a>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>
    </HOAHeaderNavbar>
  );
};

export default FinancialLedger;
