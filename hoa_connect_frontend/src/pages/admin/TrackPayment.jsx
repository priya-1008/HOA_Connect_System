import React, { useEffect, useState } from "react";
import { API_BASE_URL } from "../../api/axios";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import HOAHeaderNavbar from "./HOAHeaderNavbar";

const Payments = () => {
  const navigate = useNavigate();

  const [payments, setPayments] = useState([]);
  const [filteredPayments, setFilteredPayments] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Search States
  const [searchName, setSearchName] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  // Helper function to format date for display
  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  // Fetch payments
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return navigate("/login");

    setLoading(true);
    axios
      .get(`${API_BASE_URL}/hoaadmin/getpayments`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        setPayments(res.data || []);
        setFilteredPayments(res.data || []);
      })
      .catch(() => setError("Could not load payments."))
      .finally(() => setLoading(false));
  }, [navigate]);

  // Combined Search Filter Logic (Name + Date Range)
  useEffect(() => {
    let filtered = payments;

    // 1. Filter by Resident Name
    if (searchName) {
      filtered = filtered.filter((p) =>
        p.user?.name?.toLowerCase().includes(searchName.toLowerCase())
      );
    }

    // 2. Filter by Date Range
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

  return (
    <HOAHeaderNavbar>
      <div className="min-h-full bg-[#f4f7f9] dark:bg-[#0b1220] p-4 sm:p-6 lg:p-8">
        <main className="max-w-7xl mx-auto">
          <section className="w-full bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-5 sm:p-8">

            <h2 className="text-2xl sm:text-3xl font-extrabold mb-6 text-slate-900 dark:text-white tracking-tight">
              Payments
            </h2>

            {error && (
              <div className="mb-5 px-4 py-2.5 rounded-xl text-center font-semibold text-sm bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800">
                {error}
              </div>
            )}

            {/* ðŸ” SEARCH SECTION */}
            <div className="w-full mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
              {/* Resident Name */}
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

              {/* From Date */}
              <div className="flex flex-col">
                <label className="text-slate-700 dark:text-slate-300 text-xs font-semibold mb-1.5">From Date</label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-full py-2.5 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-[#0f766e] outline-none"
                />
              </div>

              {/* To Date */}
              <div className="flex flex-col">
                <label className="text-slate-700 dark:text-slate-300 text-xs font-semibold mb-1.5">To Date</label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-full py-2.5 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-[#0f766e] outline-none"
                />
              </div>

              {/* Reset Button */}
              <button
                onClick={() => { setSearchName(""); setFromDate(""); setToDate(""); }}
                className="w-full lg:w-auto px-5 py-2.5 bg-[#0f766e] hover:bg-[#134e4a] text-white rounded-xl text-sm font-semibold shadow-sm transition-all"
              >
                Reset
              </button>
            </div>

            {/* PAYMENTS TABLE */}
            <div className="w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="min-w-[640px] w-full text-sm">
                <thead>
                  <tr className="bg-[#134e4a] dark:bg-[#0d1526] text-white">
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