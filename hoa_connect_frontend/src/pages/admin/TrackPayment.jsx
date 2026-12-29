import React, { useEffect, useState, useCallback } from "react";
import { API_BASE_URL } from "../../api/axios";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { FileText, FileSpreadsheet, Clock, Play } from "lucide-react";
import { downloadProtectedReport } from "../../utils/downloadReport";
import HOAHeaderNavbar from "./HOAHeaderNavbar";

const INVOICE_BADGE = {
  paid: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  unpaid: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  overdue: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300",
};

const Payments = () => {
  const navigate = useNavigate();

  const [payments, setPayments] = useState([]);
  const [filteredPayments, setFilteredPayments] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [savingAuto, setSavingAuto] = useState(false);
  const [runningAuto, setRunningAuto] = useState(false);
  const [exporting, setExporting] = useState("");

  const [autoConfig, setAutoConfig] = useState({
    autoGenerateEnabled: false,
    title: "Monthly Maintenance",
    billType: "maintenance",
    amount: 2000,
    lateFee: 100,
    generationDay: 1,
    dueDaysAfterGeneration: 10,
    sendReminders: true,
    reminderDaysBeforeDue: 3,
    lastGeneratedMonth: "",
    lastRunAt: null,
  });

  const [searchName, setSearchName] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const currentMonth = new Date().toISOString().slice(0, 7);
  const [billForm, setBillForm] = useState({
    title: "Monthly Maintenance",
    billType: "maintenance",
    amount: "",
    lateFee: "0",
    billingMonth: currentMonth,
    dueDate: "",
  });

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const options = { year: "numeric", month: "short", day: "numeric" };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  const fetchAll = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    setLoading(true);
    try {
      const [payRes, invRes, cfgRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/hoaadmin/getpayments`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        axios.get(`${API_BASE_URL}/hoaadmin/invoices`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        axios.get(`${API_BASE_URL}/hoaadmin/billing-config`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      const pList = payRes.data || [];
      setPayments(pList);
      setFilteredPayments(pList);
      setInvoices(invRes.data?.invoices || []);
      if (cfgRes.data?.config) {
        setAutoConfig((prev) => ({ ...prev, ...cfgRes.data.config }));
      }
    } catch {
      setError("Could not load payments or invoices.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return navigate("/login");
    fetchAll();
  }, [navigate, fetchAll]);

  useEffect(() => {
    let filtered = payments;

    if (searchName) {
      filtered = filtered.filter((p) =>
        p.user?.name?.toLowerCase().includes(searchName.toLowerCase())
      );
    }

    if (fromDate || toDate) {
      filtered = filtered.filter((p) => {
        const pDate = new Date(p.transactionDate).setHours(0, 0, 0, 0);
        const start = fromDate ? new Date(fromDate).setHours(0, 0, 0, 0) : null;
        const end = toDate ? new Date(toDate).setHours(0, 0, 0, 0) : null;

        if (start && end) return pDate >= start && pDate <= end;
        if (start) return pDate >= start;
        if (end) return pDate <= end;
        return true;
      });
    }

    setFilteredPayments(filtered);
  }, [searchName, fromDate, toDate, payments]);

  const handleGenerateInvoices = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("token");
    setError("");
    setSuccess("");
    setGenerating(true);

    try {
      const res = await axios.post(
        `${API_BASE_URL}/hoaadmin/invoices/generate`,
        billForm,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSuccess(res.data?.message || "Invoices generated!");
      setBillForm((prev) => ({ ...prev, amount: "", dueDate: "" }));
      await fetchAll();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to generate invoices.");
    } finally {
      setGenerating(false);
    }
  };

  const handleExportDues = async (format, scope) => {
    const token = localStorage.getItem("token");
    if (!token) return;
    const key = `${format}_${scope}`;
    setError("");
    setExporting(key);
    try {
      const ext = format === "excel" ? "xlsx" : "pdf";
      const label = scope === "pending" ? "pending_dues" : "invoices_report";
      await downloadProtectedReport(
        `/hoaadmin/reports/invoices?format=${format}&scope=${scope}`,
        `${label}.${ext}`,
        token
      );
    } catch (err) {
      setError(err.message || "Failed to export report.");
    } finally {
      setExporting("");
    }
  };

  const handleSaveAutoConfig = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("token");
    setError("");
    setSuccess("");
    setSavingAuto(true);
    try {
      const res = await axios.put(
        `${API_BASE_URL}/hoaadmin/billing-config`,
        autoConfig,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data?.config) setAutoConfig((prev) => ({ ...prev, ...res.data.config }));
      setSuccess(res.data?.message || "Auto-billing schedule saved.");
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to save billing schedule.");
    } finally {
      setSavingAuto(false);
    }
  };

  const handleRunAutoNow = async () => {
    const token = localStorage.getItem("token");
    setError("");
    setSuccess("");
    setRunningAuto(true);
    try {
      const res = await axios.post(
        `${API_BASE_URL}/hoaadmin/billing-config/run-now`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSuccess(res.data?.message || "Auto-billing run completed.");
      await fetchAll();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to run automated billing.");
    } finally {
      setRunningAuto(false);
    }
  };

  return (
    <HOAHeaderNavbar>
      <div className="min-h-full bg-[#f4f7f9] dark:bg-[#0b1220] p-4 sm:p-6 lg:p-8">
        <main className="max-w-7xl mx-auto space-y-6">
          {(error || success) && (
            <div
              className={`px-4 py-2.5 rounded-xl text-center font-semibold text-sm ${
                error
                  ? "bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800"
                  : "bg-teal-50 dark:bg-teal-950/50 text-[#0f766e] dark:text-teal-300 border border-teal-200 dark:border-teal-800"
              }`}
            >
              {error || success}
            </div>
          )}

          {/* Automated Monthly Billing Schedule (Cron) Card */}
          <section className="w-full bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-5 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <Clock className="w-5 h-5 text-[#0f766e] dark:text-teal-300" />
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                    Automated Monthly Billing Schedule
                  </h2>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      autoConfig.autoGenerateEnabled
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {autoConfig.autoGenerateEnabled ? "Active (Daily 8:00 AM Cron)" : "Paused"}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Automatically generate monthly invoices, mark overdue bills, and email reminders.
                  {autoConfig.lastRunAt ? ` Last run: ${formatDate(autoConfig.lastRunAt)}` : ""}
                </p>
              </div>
              <button
                type="button"
                disabled={runningAuto}
                onClick={handleRunAutoNow}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-[#0f766e] text-[#0f766e] dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/40 text-xs sm:text-sm font-semibold transition disabled:opacity-60"
              >
                <Play className="w-4 h-4" />
                {runningAuto ? "Running..." : "Run Auto-Billing Now"}
              </button>
            </div>

            <form
              onSubmit={handleSaveAutoConfig}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
            >
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  Invoice Title
                </label>
                <input
                  type="text"
                  required
                  value={autoConfig.title}
                  onChange={(e) => setAutoConfig({ ...autoConfig, title: e.target.value })}
                  className="w-full py-2 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-[#0f766e]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  Default Amount (₹)
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={autoConfig.amount}
                  onChange={(e) => setAutoConfig({ ...autoConfig, amount: e.target.value })}
                  className="w-full py-2 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-[#0f766e]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  Late Fee (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={autoConfig.lateFee}
                  onChange={(e) => setAutoConfig({ ...autoConfig, lateFee: e.target.value })}
                  className="w-full py-2 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-[#0f766e]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  Monthly Day (1–28)
                </label>
                <input
                  type="number"
                  min="1"
                  max="28"
                  required
                  value={autoConfig.generationDay}
                  onChange={(e) => setAutoConfig({ ...autoConfig, generationDay: e.target.value })}
                  className="w-full py-2 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-[#0f766e]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  Due After (Days)
                </label>
                <input
                  type="number"
                  min="1"
                  max="28"
                  required
                  value={autoConfig.dueDaysAfterGeneration}
                  onChange={(e) =>
                    setAutoConfig({ ...autoConfig, dueDaysAfterGeneration: e.target.value })
                  }
                  className="w-full py-2 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-[#0f766e]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  Remind Before Due (Days)
                </label>
                <input
                  type="number"
                  min="1"
                  max="14"
                  value={autoConfig.reminderDaysBeforeDue}
                  onChange={(e) =>
                    setAutoConfig({ ...autoConfig, reminderDaysBeforeDue: e.target.value })
                  }
                  className="w-full py-2 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-[#0f766e]"
                />
              </div>

              <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer pt-5">
                <input
                  type="checkbox"
                  checked={Boolean(autoConfig.autoGenerateEnabled)}
                  onChange={(e) =>
                    setAutoConfig({ ...autoConfig, autoGenerateEnabled: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#0f766e] rounded"
                />
                Enable Auto-Generate
              </label>

              <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer pt-5">
                <input
                  type="checkbox"
                  checked={Boolean(autoConfig.sendReminders)}
                  onChange={(e) =>
                    setAutoConfig({ ...autoConfig, sendReminders: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#0f766e] rounded"
                />
                Auto Overdue Reminders
              </label>

              <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
                <button
                  type="submit"
                  disabled={savingAuto}
                  className="w-full sm:w-auto px-5 py-2.5 bg-[#0f766e] hover:bg-[#134e4a] text-white rounded-xl text-sm font-semibold shadow-sm transition disabled:opacity-60"
                >
                  {savingAuto ? "Saving..." : "Save Schedule"}
                </button>
              </div>
            </form>
          </section>

          {/* Generate Monthly Bills Card */}
          <section className="w-full bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-5 sm:p-8">
            <h2 className="text-xl sm:text-2xl font-bold mb-1 text-slate-900 dark:text-white tracking-tight">
              Generate Community Bills / Invoices
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mb-5">
              Issue monthly maintenance or event bills to all approved residents at once.
            </p>

            <form
              onSubmit={handleGenerateInvoices}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  Bill Title
                </label>
                <input
                  type="text"
                  required
                  value={billForm.title}
                  onChange={(e) => setBillForm({ ...billForm, title: e.target.value })}
                  className="w-full py-2.5 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-[#0f766e]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  Bill Type
                </label>
                <select
                  value={billForm.billType}
                  onChange={(e) => setBillForm({ ...billForm, billType: e.target.value })}
                  className="w-full py-2.5 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-[#0f766e]"
                >
                  <option value="maintenance">Maintenance</option>
                  <option value="event">Event</option>
                  <option value="amenity">Amenity</option>
                  <option value="penalty">Penalty</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  Amount (₹)
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  placeholder="e.g., 2500"
                  value={billForm.amount}
                  onChange={(e) => setBillForm({ ...billForm, amount: e.target.value })}
                  className="w-full py-2.5 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-[#0f766e]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  Late Fee (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={billForm.lateFee}
                  onChange={(e) => setBillForm({ ...billForm, lateFee: e.target.value })}
                  className="w-full py-2.5 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-[#0f766e]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  Billing Month
                </label>
                <input
                  type="month"
                  required
                  value={billForm.billingMonth}
                  onChange={(e) => setBillForm({ ...billForm, billingMonth: e.target.value })}
                  className="w-full py-2.5 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-[#0f766e]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  Due Date
                </label>
                <input
                  type="date"
                  required
                  value={billForm.dueDate}
                  onChange={(e) => setBillForm({ ...billForm, dueDate: e.target.value })}
                  className="w-full py-2.5 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-[#0f766e]"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
                <button
                  type="submit"
                  disabled={generating}
                  className="w-full sm:w-auto px-6 py-2.5 bg-[#0f766e] hover:bg-[#134e4a] text-white rounded-xl text-sm font-semibold shadow-sm transition disabled:opacity-60"
                >
                  {generating ? "Generating..." : "Generate Invoices"}
                </button>
              </div>
            </form>
          </section>

          {/* Community Invoices Table */}
          <section className="w-full bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-5 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
              <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                Community Invoices ({invoices.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={Boolean(exporting)}
                  onClick={() => handleExportDues("pdf", "pending")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold transition disabled:opacity-60"
                >
                  <FileText className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                  {exporting === "pdf_pending" ? "Exporting..." : "Pending Dues PDF"}
                </button>
                <button
                  type="button"
                  disabled={Boolean(exporting)}
                  onClick={() => handleExportDues("excel", "pending")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-teal-600/30 bg-teal-50 dark:bg-teal-950/50 text-[#0f766e] dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/50 text-xs font-semibold transition disabled:opacity-60"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  {exporting === "excel_pending" ? "Exporting..." : "Pending Dues Excel"}
                </button>
                <button
                  type="button"
                  disabled={Boolean(exporting)}
                  onClick={() => handleExportDues("excel", "all")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0f766e] hover:bg-[#134e4a] text-white text-xs font-semibold transition disabled:opacity-60"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  {exporting === "excel_all" ? "Exporting..." : "All Invoices Excel"}
                </button>
              </div>
            </div>
            <div className="w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="min-w-[740px] w-full text-sm">
                <thead>
                  <tr className="bg-[#134e4a] text-white">
                    <th className="p-3.5 text-left font-semibold">Resident</th>
                    <th className="p-3.5 text-left font-semibold">Title</th>
                    <th className="p-3.5 text-left font-semibold">Month</th>
                    <th className="p-3.5 text-left font-semibold">Amount</th>
                    <th className="p-3.5 text-left font-semibold">Due Date</th>
                    <th className="p-3.5 text-center font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {invoices.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-slate-500 dark:text-slate-400 italic">
                        No invoices generated yet.
                      </td>
                    </tr>
                  ) : (
                    invoices.map((inv, idx) => (
                      <tr
                        key={inv._id}
                        className={`transition-colors ${
                          idx % 2 === 0
                            ? "bg-white dark:bg-[#111a2e]"
                            : "bg-slate-50/70 dark:bg-[#17233b]/60"
                        }`}
                      >
                        <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">
                          {inv.user?.name || "—"}
                          {inv.user?.houseNumber ? ` (${inv.user.houseNumber})` : ""}
                        </td>
                        <td className="px-4 py-3 text-slate-700 dark:text-slate-200">{inv.title}</td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{inv.billingMonth}</td>
                        <td className="px-4 py-3 font-bold text-[#0f766e] dark:text-teal-300">₹{inv.amount}</td>
                        <td className="px-4 py-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {formatDate(inv.dueDate)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                              INVOICE_BADGE[inv.status] || INVOICE_BADGE.unpaid
                            }`}
                          >
                            {inv.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Completed Payments Card */}
          <section className="w-full bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-5 sm:p-8">
            <h2 className="text-xl sm:text-2xl font-bold mb-6 text-slate-900 dark:text-white tracking-tight">
              Completed Payments
            </h2>

            <div className="w-full mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
              <div className="flex flex-col">
                <label className="text-slate-700 dark:text-slate-300 text-xs font-semibold mb-1.5">Resident Name</label>
                <input
                  type="text"
                  placeholder="Search Name..."
                  value={searchName}
                  onChange={(e) => setSearchName(e.target.value)}
                  className="w-full py-2.5 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-[#0f766e] outline-none"
                />
              </div>

              <div className="flex flex-col">
                <label className="text-slate-700 dark:text-slate-300 text-xs font-semibold mb-1.5">From Date</label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-full py-2.5 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-[#0f766e] outline-none"
                />
              </div>

              <div className="flex flex-col">
                <label className="text-slate-700 dark:text-slate-300 text-xs font-semibold mb-1.5">To Date</label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-full py-2.5 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-[#0f766e] outline-none"
                />
              </div>

              <button
                onClick={() => { setSearchName(""); setFromDate(""); setToDate(""); }}
                className="w-full lg:w-auto px-5 py-2.5 bg-[#0f766e] hover:bg-[#134e4a] text-white rounded-xl text-sm font-semibold shadow-sm transition-all"
              >
                Reset
              </button>
            </div>

            <div className="w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="min-w-[640px] w-full text-sm">
                <thead>
                  <tr className="bg-[#134e4a] text-white">
                    <th className="p-3.5 text-left font-semibold">Resident</th>
                    <th className="p-3.5 text-left font-semibold">Email</th>
                    <th className="p-3.5 text-left font-semibold">Bill Type</th>
                    <th className="p-3.5 text-left font-semibold">Amount</th>
                    <th className="p-3.5 text-center font-semibold">Payment Date</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="text-center py-8 text-slate-500 dark:text-slate-400 italic">Loading...</td>
                    </tr>
                  ) : filteredPayments.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center font-medium py-8 text-slate-500 dark:text-slate-400 italic">
                        No payments found for this selection.
                      </td>
                    </tr>
                  ) : (
                    filteredPayments.map((payment, index) => (
                      <tr
                        key={payment._id}
                        className={`transition-colors ${
                          index % 2 === 0
                            ? "bg-white dark:bg-[#111a2e]"
                            : "bg-slate-50/70 dark:bg-[#17233b]/60"
                        } hover:bg-teal-50/60 dark:hover:bg-slate-800/70`}
                      >
                        <td className="px-4 py-3 text-slate-900 dark:text-slate-100 font-semibold">{payment.user?.name}</td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{payment.user?.email}</td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300 capitalize">{payment.billType}</td>
                        <td className="px-4 py-3 font-bold text-[#0f766e] dark:text-teal-300">₹{payment.amount}</td>
                        <td className="px-4 py-3 text-slate-500 dark:text-slate-400 text-center whitespace-nowrap">{formatDate(payment.transactionDate)}</td>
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

export default Payments;
