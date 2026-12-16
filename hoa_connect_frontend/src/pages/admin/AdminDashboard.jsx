import React, { useEffect, useState } from "react";
import { API_BASE_URL } from "../../api/axios";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import HOAHeaderNavbar from "./HOAHeaderNavbar";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
  AreaChart, Area, PieChart, Pie
} from "recharts";
import {
  UsersIcon, BellIcon, CurrencyDollarIcon, MegaphoneIcon, 
  ClipboardDocumentListIcon, CalendarDaysIcon,
} from "@heroicons/react/24/outline";

const StatCard = ({ title, value, color, icon: Icon }) => (
  <div className="bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-5 sm:p-6 flex flex-col items-start justify-center hover:shadow-md transition-all duration-200">
    <div className="flex items-center gap-3 mb-2">
      <div className="p-2 rounded-xl bg-teal-50 dark:bg-[#17233b]">
        <Icon className={`w-6 h-6 ${color}`} />
      </div>
      <h3 className="text-sm sm:text-base font-semibold text-slate-600 dark:text-slate-300">{title}</h3>
    </div>
    <p className={`text-2xl sm:text-3xl font-extrabold ${color} mt-1`}>{value}</p>
  </div>
);

const Dashboard = () => {
  const navigate = useNavigate();
  const [data, setData] = useState({
    notifications: 0, residents: 0, hoaAdmins: 0,
    complaints: 0, announcements: 0, amenities: 0, totalPayments: 0,
  });

  // State for monthly data
  const [monthlyPayments, setMonthlyPayments] = useState([]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) navigate("/login");

    axios.get(`${API_BASE_URL}/hoaadmin/dashboard`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        setData(res.data.data);
        // Assuming your backend provides monthly breakdown: res.data.data.monthlyHistory
        // Placeholder data if backend isn't ready:
        setMonthlyPayments(res.data.data.monthlyHistory || [
          { month: "Jan", amount: 4000 },
          { month: "Feb", amount: 3000 },
          { month: "Mar", amount: 5000 },
          { month: "Apr", amount: res.data.data.totalPayments } 
        ]);
      })
      .catch(() => console.log("Error fetching analytics"));
  }, [navigate]);

  const resourceData = [
    { name: "Residents", count: data.residents },
    { name: "Amenities", count: data.amenities }
  ];

  const distributionData = [
    { name: "Complaints", value: data.complaints, color: "#ef4444" },
    { name: "Announcements", value: data.announcements, color: "#f97316" },
    { name: "Notifications", value: data.notifications, color: "#2563eb" },
  ];

  return (
    <HOAHeaderNavbar>
      <div className="min-h-full bg-[#f4f7f9] dark:bg-[#0b1220] p-4 sm:p-6 lg:p-8">
        <main className="max-w-7xl mx-auto space-y-6 pb-10">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Admin Dashboard
            </h1>
          </div>

          {/* Stats Grid */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            <StatCard title="Total Notifications" value={data.notifications} color="text-blue-600 dark:text-blue-400" icon={BellIcon} />
            <StatCard title="Total Residents" value={data.residents} color="text-emerald-600 dark:text-emerald-400" icon={UsersIcon} />
            <StatCard title="Complaints" value={data.complaints} color="text-red-600 dark:text-red-400" icon={ClipboardDocumentListIcon} />
            <StatCard title="Announcements" value={data.announcements} color="text-orange-500 dark:text-orange-400" icon={MegaphoneIcon} />
            <StatCard title="Amenities" value={data.amenities} color="text-[#0f766e] dark:text-teal-400" icon={CalendarDaysIcon} />
            <StatCard title="Total Payments" value={`₹${data.totalPayments.toLocaleString()}`} color="text-emerald-600 dark:text-emerald-400" icon={CurrencyDollarIcon} />
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 1. Monthly Revenue Collection (Area Chart) */}
            <div className="bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm lg:col-span-2">
              <h3 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100 mb-4">Monthly Revenue Trend (₹)</h3>
              <div className="h-[260px] sm:h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthlyPayments}>
                    <defs>
                      <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0f766e" stopOpacity={0.6}/>
                        <stop offset="95%" stopColor="#0f766e" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#cbd5e1" />
                    <XAxis dataKey="month" tick={{fill: '#64748b', fontWeight: '600', fontSize: 12}} />
                    <YAxis tick={{fill: '#64748b', fontSize: 12}} />
                    <Tooltip contentStyle={{ borderRadius: "10px", border: "1px solid #e2e8f0" }} />
                    <Area type="monotone" dataKey="amount" stroke="#0f766e" strokeWidth={3} fillOpacity={1} fill="url(#colorAmount)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 2. Resources Comparison (Bar Chart) */}
            <div className="bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm">
              <h3 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100 mb-4">Resources Count</h3>
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={resourceData}>
                    <XAxis dataKey="name" tick={{fill: '#64748b', fontSize: 12}} />
                    <YAxis tick={{fill: '#64748b', fontSize: 12}} />
                    <Tooltip cursor={{fill: 'rgba(15,118,110,0.08)'}} />
                    <Bar dataKey="count" radius={[10, 10, 0, 0]} barSize={52}>
                        <Cell fill="#0f766e" />
                        <Cell fill="#14b8a6" />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 3. Communication Distribution (Pie Chart) */}
            <div className="bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm">
              <h3 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100 mb-4">Alert Distribution</h3>
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={distributionData}
                      cx="50%" cy="50%"
                      innerRadius={50} outerRadius={80}
                      paddingAngle={5} dataKey="value"
                      label={({percent}) => `${(percent * 100).toFixed(0)}%`}
                    >
                      {distributionData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>
        </main>
      </div>
    </HOAHeaderNavbar>
  );
};

export default Dashboard;