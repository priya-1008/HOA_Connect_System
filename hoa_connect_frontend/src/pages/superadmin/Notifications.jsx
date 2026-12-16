import React, { useEffect, useState } from "react";
import { API_BASE_URL } from "../../api/axios";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";
import ENDPOINTS from "../../api/endpoints";
import useFetch from "../../hooks/useFetch";
import HeaderNavbar from "./HeaderNavbar";

const StatCard = ({ title, value, color, darkMode }) => (
  <div
    className={`p-6 rounded-xl shadow-lg transition-colors duration-300 ${
      darkMode
        ? "bg-gradient-to-br from-teal-100 via-blue-100 to-teal-900 text-gray-700 border border-violet-800"
        : "bg-gradient-to-br from-teal-100 via-indigo-50 to-teal-900 text-violet-900 border border-violet-300"
    }`}
  >
    <p className="text-sm font-medium mb-1 text-teal-900">{title}</p>
    <h2 className={`text-4xl font-extrabold mt-2 ${color}`}>{value}</h2>
  </div>
);

const SystemNotification = () => {
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");

  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("darkMode") === "true"
  );

  const [communities, setCommunities] = useState([]);
  const [selectedCommunity, setSelectedCommunity] = useState("");
  const [search, setSearch] = useState("");

  const { data: announcements } = useFetch(
    `${API_BASE_URL}/superadmin/getnotifications`
  );

  const token = localStorage.getItem("token");

  // ðŸ”¥ FIXED: FETCH COMMUNITIES PROPERLY
  useEffect(() => {
    const fetchCommunities = async () => {
      try {
        const res = await api.get(
          `${API_BASE_URL}/superadmin/getcommunities`,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        // FIX: use correct field name (name)
        setCommunities(res.data.communities || []);
      } catch (err) {
        console.error("Error fetching communities", err);
      }
    };
    fetchCommunities();
  }, [token]);

  // Dark Mode toggle
  useEffect(() => {
    localStorage.setItem("darkMode", darkMode);
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  // Role protection
  useEffect(() => {
    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");

    if (!token || role !== "superadmin") {
      alert("Access Denied. Only Super Admins can view this page.");
      navigate("/login");
    }
  }, [navigate]);

  // Send Notification
  const sendNotification = async (e) => {
    e.preventDefault();

    if (!title.trim() || !message.trim()) {
      alert("Please enter title & message.");
      return;
    }

    try {
      const body = {
        title,
        message,
        communityId: selectedCommunity || null,
      };

      await api.post(
        `${API_BASE_URL}/superadmin/addnotifications`,
        body,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setTitle("");
      setMessage("");
      setSelectedCommunity("");

      window.location.reload();
    } catch (err) {
      console.error(err);
      alert("Failed to send notification");
    }
  };

  const list = Array.isArray(announcements)
    ? announcements
    : announcements?.notifications || [];

  const filteredNotifications = list.filter((n) => {
    const matchCommunity =
      !selectedCommunity || n.community === selectedCommunity;

    const matchSearch =
      n.title.toLowerCase().includes(search.toLowerCase()) ||
      n.message.toLowerCase().includes(search.toLowerCase());

    return matchCommunity && matchSearch;
  });

  return (
    <HeaderNavbar darkMode={darkMode} setDarkMode={setDarkMode}>
      <main className="max-w-7xl mx-auto">
        <section className="rounded-2xl shadow-sm p-5 sm:p-8 bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 transition-colors">
          <h2 className="text-2xl sm:text-3xl font-extrabold mb-6 text-slate-900 dark:text-white tracking-tight">
            System Notifications
          </h2>

          <form
            onSubmit={sendNotification}
            className="flex flex-col gap-4 mb-6"
          >
            <div className="flex flex-col md:flex-row gap-3">
              <input
                type="text"
                placeholder="Notification title"
                className="border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white p-3 rounded-xl flex-1 text-sm sm:text-base outline-none focus:ring-2 focus:ring-[#0f766e]"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />

              <input
                type="text"
                placeholder="Notification message"
                className="border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white p-3 rounded-xl flex-1 text-sm sm:text-base outline-none focus:ring-2 focus:ring-[#0f766e]"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <select
                className="flex-1 p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white text-sm sm:text-base outline-none focus:ring-2 focus:ring-[#0f766e]"
                value={selectedCommunity}
                onChange={(e) => setSelectedCommunity(e.target.value)}
              >
                <option value="">All Communities</option>

                {communities.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                className="w-full sm:w-auto bg-[#0f766e] hover:bg-[#134e4a] text-white px-6 py-3 rounded-xl shadow-sm font-semibold text-sm sm:text-base transition"
              >
                Send
              </button>
            </div>
          </form>

          <div className="mb-4">
            <input
              type="text"
              placeholder="Search notifications..."
              className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-[#0f766e]"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="p-4 sm:p-5 rounded-xl bg-slate-50 dark:bg-[#17233b] border border-slate-200 dark:border-slate-700">
            <h3 className="text-lg sm:text-xl font-bold mb-3 text-slate-900 dark:text-white">
              All Notifications
            </h3>

            <ul className="space-y-3 max-h-72 overflow-y-auto">
              {filteredNotifications.length > 0 ? (
                filteredNotifications.map((n) => (
                  <li
                    key={n._id}
                    className="border-b border-slate-200 dark:border-slate-700 pb-2.5 flex flex-col gap-1"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-base">📢</span>
                      <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                        {n.title}{" "}
                        {n.community?.name && (
                          <span className="text-xs text-[#0f766e] dark:text-teal-300">
                            ({n.community.name})
                          </span>
                        )}
                      </span>
                    </div>
                    <span className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 pl-6">{n.message}</span>
                  </li>
                ))
              ) : (
                <p className="text-sm text-slate-500 dark:text-slate-400 italic">
                  No notifications found.
                </p>
              )}
            </ul>
          </div>
        </section>
      </main>
    </HeaderNavbar>
  );
};

export default SystemNotification;
