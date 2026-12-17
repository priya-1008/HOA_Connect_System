import React, { useState, useEffect, useCallback } from "react";
import { API_BASE_URL } from "../../api/axios";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import HOAHeaderNavbar from "./HOAHeaderNavbar";

const ResidentPayment = () => {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const [user, setUser] = useState(null);
  const [community, setCommunity] = useState(null);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    amount: "",
    billType: "",
    method: "UPI",
  });

  const [showGateway, setShowGateway] = useState(false);
  const [transaction, setTransaction] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [payments, setPayments] = useState([]);
  const [invoices, setInvoices] = useState([]);

  const formatDateTime = (date) => {
    if (!date) return "N/A";
    const d = new Date(date);
    return d.toLocaleString("en-IN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    });
  };

  const fetchPayments = useCallback(() => {
    if (!token) return;
    axios
      .get(`${API_BASE_URL}/resident/getpaymenthistory`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => setPayments(res.data.payments || []))
      .catch(() => console.log("Error loading payments"));
  }, [token]);

  const fetchInvoices = useCallback(() => {
    if (!token) return;
    axios
      .get(`${API_BASE_URL}/resident/invoices`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => setInvoices(res.data.invoices || []))
      .catch(() => console.log("Error loading invoices"));
  }, [token]);

  useEffect(() => {
    if (!token) return navigate("/login");

    axios
      .get(`${API_BASE_URL}/resident/getmyprofile`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        setUser(res.data.profile);
        setCommunity(res.data.profile.community);
        fetchPayments();
        fetchInvoices();
      })
      .catch(() => setError("Failed to load profile"))
      .finally(() => setLoading(false));
  }, [navigate, token, fetchPayments, fetchInvoices]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError("");
    setSuccess("");
  };

  const initiatePayment = async (invoice = null) => {
    if (!invoice && (!form.amount || !form.billType)) {
      setError("Please fill all fields");
      return;
    }

    try {
      setError("");
      setSuccess("");
      const payload = invoice
        ? { invoiceId: invoice._id, method: form.method || "UPI" }
        : {
            ...form,
            userId: user?._id,
            communityId: user?.community?._id || community,
          };

      const res = await axios.post(
        `${API_BASE_URL}/resident/payment/initiate`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setTransaction({
        ...res.data,
        displayAmount: res.data.amount || form.amount,
        displayBillType: res.data.billType || form.billType,
      });
      setShowGateway(true);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to initiate payment. Try again."
      );
    }
  };

  const completePayment = async () => {
    try {
      await axios.put(
        `${API_BASE_URL}/resident/payment/${transaction.paymentId}/success`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setSuccess("Payment Successful! Receipt generated and emailed.");
      setShowGateway(false);
      setForm((prev) => ({ ...prev, amount: "", billType: "" }));
      fetchPayments();
      fetchInvoices();
    } catch {
      setError("Payment failed");
    }
  };

  const downloadReceipt = async (transactionId) => {
    try {
      const res = await axios.get(
        `${API_BASE_URL}/resident/payment/receipt/${transactionId}`,
        {
          responseType: "blob",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.download = `receipt_${transactionId}.pdf`;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch {
      setError("Failed to download receipt");
    }
  };

  const pendingInvoices = invoices.filter((i) => i.status !== "paid");

  if (loading) return <h2 className="text-center mt-20 text-slate-600 dark:text-slate-300 font-semibold">Loading...</h2>;

  return (
    <HOAHeaderNavbar>
      <div className="min-h-full bg-[#f4f7f9] dark:bg-[#0b1220] p-4 sm:p-6 lg:p-8">
        <main className="max-w-7xl mx-auto space-y-6">
          {/* Pending Invoices / Monthly Dues */}
          {pendingInvoices.length > 0 && (
            <section className="w-full bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 p-5 sm:p-8 rounded-2xl shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                  Pending Dues &amp; Invoices
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                  {pendingInvoices.length} Due
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {pendingInvoices.map((inv) => (
                  <div
                    key={inv._id}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-[#17233b] border border-slate-200 dark:border-slate-700 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-bold text-slate-900 dark:text-white text-sm">
                          {inv.title}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${
                            inv.isOverdue
                              ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                              : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                          }`}
                        >
                          {inv.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Month: {inv.billingMonth} • Due: {new Date(inv.dueDate).toLocaleDateString()}
                      </p>
                      <div className="mt-2 text-lg font-extrabold text-[#0f766e] dark:text-teal-300">
                        ₹{inv.totalPayable}
                        {inv.isOverdue && inv.lateFee > 0 && (
                          <span className="text-xs font-normal text-red-600 dark:text-red-400 ml-2">
                            (includes ₹{inv.lateFee} late fee)
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => initiatePayment(inv)}
                      className="w-full py-2 bg-[#0f766e] hover:bg-[#134e4a] text-white rounded-xl text-xs sm:text-sm font-semibold transition"
                    >
                      Pay Due (₹{inv.totalPayable})
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* PAYMENT FORM */}
          <div className="w-full max-w-2xl mx-auto bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 p-5 sm:p-8 rounded-2xl shadow-sm">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-center mb-6 text-slate-900 dark:text-white tracking-tight">
              Payments
            </h2>

            {!showGateway && (
              <div className="flex flex-col gap-4">
                <input
                  type="number"
                  name="amount"
                  placeholder="Enter Amount"
                  value={form.amount}
                  onChange={handleChange}
                  className="w-full py-3 px-4 text-sm sm:text-base text-slate-900 dark:text-white rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] outline-none focus:ring-2 focus:ring-[#0f766e]"
                />

                <select
                  name="billType"
                  value={form.billType}
                  onChange={handleChange}
                  className="w-full py-3 px-4 text-sm sm:text-base text-slate-900 dark:text-white rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] outline-none focus:ring-2 focus:ring-[#0f766e]"
                >
                  <option value="">Select Bill Type</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="amenity">Amenity</option>
                  <option value="penalty">Penalty</option>
                  <option value="event">Event Charges</option>
                  <option value="other">Other Charges</option>
                </select>

                <select
                  name="method"
                  value={form.method}
                  onChange={handleChange}
                  className="w-full py-3 px-4 text-sm sm:text-base text-slate-900 dark:text-white rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] outline-none focus:ring-2 focus:ring-[#0f766e]"
                >
                  <option value="UPI">UPI</option>
                  <option value="Credit card">Credit Card</option>
                  <option value="Debit Card">Debit Card</option>
                </select>

                <button
                  onClick={() => initiatePayment(null)}
                  className="w-full py-3 text-base bg-[#0f766e] hover:bg-[#134e4a] text-white font-semibold rounded-xl transition shadow-sm"
                >
                  Proceed to Pay
                </button>
              </div>
            )}
          </div>

          {/* PAYMENT SUMMARY + PAYMENT HISTORY */}
          <section className="w-full bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-5 sm:p-8">
            {showGateway && transaction && (
              <div className="max-w-lg mx-auto bg-slate-50 dark:bg-[#17233b] border border-slate-200 dark:border-slate-700 rounded-2xl p-6 mb-8 space-y-2 text-sm sm:text-base">
                <h3 className="text-xl sm:text-2xl font-bold text-center text-[#0f766e] dark:text-teal-300 mb-4">
                  Payment Summary
                </h3>

                <p>
                  <strong>Amount:</strong> ₹{transaction.displayAmount}
                </p>
                <p>
                  <strong>Bill Type:</strong> {transaction.displayBillType}
                </p>
                <p>
                  <strong>Payment Method:</strong> {form.method}
                </p>
                <p className="break-all">
                  <strong>Transaction ID:</strong> {transaction.transactionId}
                </p>

                <div className="flex flex-col sm:flex-row gap-3 pt-4">
                  <button
                    onClick={completePayment}
                    className="flex-1 py-2.5 bg-[#0f766e] hover:bg-[#134e4a] text-white rounded-xl font-semibold transition"
                  >
                    Pay Now
                  </button>

                  <button
                    onClick={() => setShowGateway(false)}
                    className="flex-1 py-2.5 bg-slate-500 hover:bg-slate-600 text-white rounded-xl font-semibold transition"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {(error || success) && (
              <div
                className={`mb-5 px-4 py-2.5 rounded-xl text-center text-sm font-semibold ${
                  error
                    ? "bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800"
                    : "bg-teal-50 dark:bg-teal-950/50 text-[#0f766e] dark:text-teal-300 border border-teal-200 dark:border-teal-800"
                }`}
              >
                {error || success}
              </div>
            )}

            <div className="w-full">
              <h2 className="text-xl sm:text-2xl font-bold mb-5 text-slate-900 dark:text-white">
                Payments History
              </h2>

              <div className="w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="min-w-[680px] w-full text-sm">
                  <thead>
                    <tr className="bg-[#134e4a] text-white">
                      <th className="p-3.5 font-semibold text-left">Transaction ID</th>
                      <th className="p-3.5 font-semibold text-left">Amount</th>
                      <th className="p-3.5 font-semibold text-left">Bill Type</th>
                      <th className="p-3.5 font-semibold text-left">Status</th>
                      <th className="p-3.5 font-semibold text-left">Date</th>
                      <th className="p-3.5 font-semibold text-center">Receipt</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {payments.length === 0 && (
                      <tr>
                        <td colSpan="6" className="p-8 text-slate-500 dark:text-slate-400 text-center italic">
                          No payments found.
                        </td>
                      </tr>
                    )}

                    {payments.map((p, index) => (
                      <tr
                        key={p._id}
                        className={`transition-colors ${
                          index % 2 === 0
                            ? "bg-white dark:bg-[#111a2e]"
                            : "bg-slate-50/70 dark:bg-[#17233b]/60"
                        } hover:bg-teal-50/60 dark:hover:bg-slate-800/70`}
                      >
                        <td className="px-4 py-3 text-slate-900 dark:text-slate-100 font-mono text-xs">{p.transactionId}</td>
                        <td className="px-4 py-3 text-[#0f766e] dark:text-teal-300 font-bold">₹{p.amount}</td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300 capitalize">{p.billType}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                              p.status === "completed"
                                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {formatDateTime(p.transactionDate)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {p.status === "completed" ? (
                            <button
                              onClick={() => downloadReceipt(p.transactionId)}
                              className="bg-[#0f766e] hover:bg-[#134e4a] text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition"
                            >
                              Download
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">Not Available</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </main>
      </div>
    </HOAHeaderNavbar>
  );
};

export default ResidentPayment;
