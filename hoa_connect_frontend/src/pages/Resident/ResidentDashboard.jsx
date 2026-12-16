import React, { useEffect, useState } from "react";
import { API_BASE_URL } from "../../api/axios";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import HOAHeaderNavbar from "./HOAHeaderNavbar";
import {
  MegaphoneIcon,
  ClipboardDocumentListIcon,
  CalendarDaysIcon,
  BellIcon,
  ChartPieIcon,
} from "@heroicons/react/24/outline";

const StatCard = ({ title, value, color, icon: Icon }) => (
  <div className="bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-5 sm:p-6 flex flex-col items-start justify-center hover:shadow-md transition-all duration-200">
    <div className="flex items-center gap-3 mb-2">
      <div className="p-2 rounded-xl bg-teal-50 dark:bg-[#17233b]">
        <Icon className={`w-6 h-6 ${color}`} />
      </div>
      <h3 className="text-sm sm:text-base font-semibold text-slate-600 dark:text-slate-300">
        {title}
      </h3>
    </div>
    <p className={`text-2xl sm:text-3xl font-extrabold ${color} mt-1`}>{value}</p>
  </div>
);

const Dashboard = () => {
  const navigate = useNavigate();
  const [data, setData] = useState({
    notifications: 0,
    complaints: 0,
    announcements: 0,
    amenities: 0,
    polls: 0,
  });

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) navigate("/login");

    axios
      .get(`${API_BASE_URL}/resident/dashboard/counts`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => setData(res.data))
      .catch(() => console.log("Error fetching dashboard data"));
  }, [navigate]);

  return (
    <HOAHeaderNavbar>
      <div className="min-h-full bg-[#f4f7f9] dark:bg-[#0b1220] p-4 sm:p-6 lg:p-8">
        <main className="max-w-7xl mx-auto space-y-6 pb-10">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Resident Dashboard
            </h1>
          </div>

          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            <StatCard
              title="New Notifications"
              value={data.notifications}
              color="text-purple-700 dark:text-purple-400"
              icon={BellIcon}
            />

            <StatCard
              title="Total Complaints"
              value={data.complaints}
              color="text-red-600 dark:text-red-400"
              icon={ClipboardDocumentListIcon}
            />

            <StatCard
              title="New Announcements"
              value={data.announcements}
              color="text-orange-500 dark:text-orange-400"
              icon={MegaphoneIcon}
            />

            <StatCard
              title="Amenities"
              value={data.amenities}
              color="text-[#0f766e] dark:text-teal-400"
              icon={CalendarDaysIcon}
            />

            <StatCard
              title="New Polls"
              value={data.polls}
              color="text-blue-600 dark:text-blue-400"
              icon={ChartPieIcon}
            />
          </section>
        </main>
      </div>
    </HOAHeaderNavbar>
  );
};

export default Dashboard;
