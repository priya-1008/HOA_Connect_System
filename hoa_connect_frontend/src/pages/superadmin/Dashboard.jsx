import React, { useEffect, useState } from "react";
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
  ResponsiveContainer,
  Cell,
} from "recharts";
import HeaderNavbar from "./HeaderNavbar";

const StatCard = ({ title, value, color }) => (
  <div className="p-5 sm:p-6 rounded-2xl shadow-sm bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 transition-colors duration-200">
    <p className="text-sm sm:text-base font-semibold text-slate-600 dark:text-slate-300">
      {title}
    </p>
    <h2 className={`text-2xl sm:text-3xl font-extrabold mt-2 ${color}`}>{value}</h2>
  </div>
);

const Dashboard = () => {
  const navigate = useNavigate();

  // ðŸ§  State
  const [darkMode, setDarkMode] = useState(
    localStorage.getItem("darkMode") === "true"
  );

  const [stats, setStats] = useState({
    totalCommunities: 0,
    totalHOAAdmins: 0,
    totalAmenities: 0,
  });

  // Data mapping for Recharts
  const chartData = [
    { name: "Communities", count: stats.totalCommunities, color: "#2563eb" },
    { name: "HOA Admins", count: stats.totalHOAAdmins, color: "#9333ea" },
    { name: "Amenities", count: stats.totalAmenities, color: "#16a34a" },
  ];

  useEffect(() => {
    localStorage.setItem("darkMode", darkMode);
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  useEffect(() => {
    axios
      .get(`${API_BASE_URL}/superadmin/dashboard`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      })
      .then((res) =>
        setStats({
          totalCommunities: res.data.totalCommunities,
          totalHOAAdmins: res.data.totalHOAAdmins,
          totalAmenities: res.data.totalAmenities,
        })
      )
      .catch((err) => console.error("Error loading stats:", err));
  }, []);

  return (
    <HeaderNavbar darkMode={darkMode} setDarkMode={setDarkMode}>
      <main className="max-w-7xl mx-auto space-y-6">
        {/* Dashboard Header */}
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Super Admin Dashboard
        </h1>

        {/* Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
          <StatCard
            title="Total Communities"
            value={stats.totalCommunities}
            color="text-blue-600 dark:text-blue-400"
          />
          <StatCard
            title="HOA Admins"
            value={stats.totalHOAAdmins}
            color="text-purple-600 dark:text-purple-400"
          />
          <StatCard
            title="Total Amenities"
            value={stats.totalAmenities}
            color="text-[#0f766e] dark:text-teal-400"
          />
        </div>

        {/* Analytics Section */}
        <section className="rounded-2xl shadow-sm p-5 sm:p-6 bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 transition-colors">
          <h3 className="text-lg sm:text-xl font-bold mb-4 border-b border-slate-200 dark:border-slate-800 pb-3 text-slate-900 dark:text-white">
            Global Analytics Overview
          </h3>

          <div className="h-[260px] sm:h-[300px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={darkMode ? "#334155" : "#e2e8f0"}
                />
                <XAxis
                  dataKey="name"
                  tick={{ fill: darkMode ? "#cbd5e1" : "#475569", fontSize: 12 }}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fill: darkMode ? "#cbd5e1" : "#475569", fontSize: 12 }}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ fill: "rgba(15,118,110,0.08)" }}
                  contentStyle={{ borderRadius: "10px", border: "1px solid #e2e8f0" }}
                />
                <Bar dataKey="count" radius={[10, 10, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </main>
    </HeaderNavbar>
  );
};

export default Dashboard;
