import React, { useEffect, useState } from "react";
import { API_BASE_URL } from "../../api/axios";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import HeaderNavbar from "./HeaderNavbar";

import {
  HomeIcon,
  BuildingOffice2Icon,
  UsersIcon,
  CurrencyDollarIcon,
  BellIcon,
  ArrowRightOnRectangleIcon,
  SunIcon,
  MoonIcon,
} from "@heroicons/react/24/outline";

// ðŸ§© NavLink for sidebar (if needed elsewhere)
const NavLink = ({ icon: Icon, children, isActive, onClick }) => {
  const baseClasses =
    "w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all font-medium";
  const activeClasses = "bg-blue-600 text-white shadow-md hover:bg-blue-700";
  const inactiveClasses =
    "text-gray-700 hover:bg-blue-200 dark:text-gray-200 dark:hover:bg-gray-700";
  return (
    <button
      onClick={onClick}
      className={`${baseClasses} ${isActive ? activeClasses : inactiveClasses}`}
    >
      <Icon className="w-5 h-5" />
      {children}
    </button>
  );
};

const PaymentsReport = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [darkMode, setDarkMode] = useState(
    localStorage.getItem("darkMode") === "true"
  );
  const navigate = useNavigate();

  useEffect(() => {
    localStorage.setItem("darkMode", darkMode);
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userRole = localStorage.getItem("role");

    if (!token || userRole !== "superadmin") {
      alert("Access Denied. Only Super Admins can view this page.");
      navigate("/login");
      return;
    }

    const config = { headers: { Authorization: `Bearer ${token}` } };

    axios 
      .get(`${API_BASE_URL}/superadmin/payments/global`, config)
      .then((res) => setPayments(res.data?.data || []))
      .catch(() => setError("Failed to load payments"))
      .finally(() => setLoading(false));
  }, [navigate]);

  const total = payments?.reduce((sum, p) => sum + (p.amount || 0), 0) || 0;

  return (
    <HeaderNavbar darkMode={darkMode} setDarkMode={setDarkMode}>
      <main className="max-w-7xl mx-auto">
        <section className="rounded-2xl shadow-sm p-5 sm:p-8 bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 transition-colors duration-200">
          <h2 className="text-2xl sm:text-3xl font-extrabold mb-6 text-slate-900 dark:text-white tracking-tight">
            Payments & Reports
          </h2>

          {error && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 text-sm font-semibold text-center">
              {error}
            </div>
          )}

          {/* Stats Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <div className="p-5 rounded-xl bg-teal-50 dark:bg-[#17233b] text-[#0f766e] dark:text-teal-300 border border-teal-200/80 dark:border-slate-700 text-center font-semibold">
              <div className="text-xs uppercase tracking-wider opacity-80">Total Payments</div>
              <div className="text-2xl font-extrabold mt-1">₹{total.toLocaleString()}</div>
            </div>
            <div className="p-5 rounded-xl bg-blue-50 dark:bg-[#17233b] text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-slate-700 text-center font-semibold">
              <div className="text-xs uppercase tracking-wider opacity-80">Transactions</div>
              <div className="text-2xl font-extrabold mt-1">{payments.length}</div>
            </div>
            <div className="p-5 rounded-xl bg-purple-50 dark:bg-[#17233b] text-purple-700 dark:text-purple-300 border border-purple-200/80 dark:border-slate-700 text-center font-semibold">
              <div className="text-xs uppercase tracking-wider opacity-80">Recent Payment</div>
              <div className="text-2xl font-extrabold mt-1">
                {payments.length > 0 ? `₹${payments[0].amount}` : "No records"}
              </div>
            </div>
          </div>

          {/* Table Section */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="min-w-[540px] w-full text-sm text-left">
              <thead>
                <tr className="bg-[#134e4a] dark:bg-[#0d1526] text-white">
                  <th className="px-4 py-3.5 font-semibold">Resident</th>
                  <th className="px-4 py-3.5 font-semibold">Community</th>
                  <th className="px-4 py-3.5 font-semibold">Amount</th>
                  <th className="px-4 py-3.5 font-semibold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td colSpan="4" className="py-8 text-center text-slate-500 dark:text-slate-400 italic">Loading...</td>
                  </tr>
                ) : payments.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="py-8 text-center text-slate-500 dark:text-slate-400 italic">No payment records found.</td>
                  </tr>
                ) : (
                  payments.map((p, idx) => (
                    <tr
                      key={p._id}
                      className={`transition-colors ${
                        idx % 2 === 0
                          ? "bg-white dark:bg-[#111a2e]"
                          : "bg-slate-50/70 dark:bg-[#17233b]/60"
                      } hover:bg-teal-50/60 dark:hover:bg-slate-800/70`}
                    >
                      <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">{p.resident?.name || "N/A"}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{p.community?.name || "N/A"}</td>
                      <td className="px-4 py-3 font-bold text-[#0f766e] dark:text-teal-300">
                        ₹{p.amount}
                      </td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {new Date(p.date).toLocaleDateString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </HeaderNavbar>
  );
};

export default PaymentsReport;
