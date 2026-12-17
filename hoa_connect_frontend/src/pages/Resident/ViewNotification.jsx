import React, { useEffect, useState, useCallback } from "react";
import { API_BASE_URL } from "../../api/axios";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import HOAHeaderNavbar from "./HOAHeaderNavbar";

const Notifications = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchNotifications = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) return navigate("/login");
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE_URL}/resident/getnotification`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setNotifications(res.data?.notifications || []);
      setUnreadCount(res.data?.unreadCount || 0);
      setError("");
    } catch {
      setError("Could not load notifications.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const markRead = async (id) => {
    const token = localStorage.getItem("token");
    try {
      await axios.put(
        `${API_BASE_URL}/resident/notifications/${id}/read`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
      window.dispatchEvent(new Event("notificationsUpdated"));
    } catch {
      setError("Could not mark notification as read.");
    }
  };

  const markAllRead = async () => {
    const token = localStorage.getItem("token");
    try {
      await axios.put(
        `${API_BASE_URL}/resident/notifications/read-all`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      window.dispatchEvent(new Event("notificationsUpdated"));
    } catch {
      setError("Could not mark all notifications as read.");
    }
  };

  return (
    <HOAHeaderNavbar>
      <div className="min-h-full bg-[#f4f7f9] dark:bg-[#0b1220] p-4 sm:p-6 lg:p-8">
        <main className="max-w-7xl mx-auto">
          <section className="w-full bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-5 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
              <div className="flex items-center gap-3">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  Notifications
                </h2>
                {unreadCount > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                    {unreadCount} Unread
                  </span>
                )}
              </div>

              {unreadCount > 0 && (
                <button
                  onClick={markAllRead}
                  className="self-start sm:self-auto px-4 py-2 rounded-xl bg-[#0f766e] hover:bg-[#134e4a] text-white text-xs sm:text-sm font-semibold transition"
                >
                  Mark All as Read
                </button>
              )}
            </div>

            {error && (
              <div className="mb-5 px-4 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 text-center font-semibold text-sm">
                {error}
              </div>
            )}

            <div className="w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="min-w-[680px] w-full text-sm">
                <thead>
                  <tr className="bg-[#134e4a] text-white">
                    <th className="p-3.5 font-semibold text-left">Status</th>
                    <th className="p-3.5 font-semibold text-left">Title</th>
                    <th className="p-3.5 font-semibold text-left">Message</th>
                    <th className="p-3.5 font-semibold text-left">Created By</th>
                    <th className="p-3.5 font-semibold text-left">Date &amp; Time</th>
                    <th className="p-3.5 font-semibold text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-slate-500 dark:text-slate-400 italic">
                        Loading...
                      </td>
                    </tr>
                  ) : notifications.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="text-center font-medium py-8 text-slate-500 dark:text-slate-400 italic"
                      >
                        No notifications found.
                      </td>
                    </tr>
                  ) : (
                    notifications.map((n, index) => (
                      <tr
                        key={n._id}
                        className={`transition-colors ${
                          !n.isRead
                            ? "bg-teal-50/70 dark:bg-teal-950/30"
                            : index % 2 === 0
                            ? "bg-white dark:bg-[#111a2e]"
                            : "bg-slate-50/70 dark:bg-[#17233b]/60"
                        } hover:bg-teal-50/80 dark:hover:bg-slate-800/70`}
                      >
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              !n.isRead
                                ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                                : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                            }`}
                          >
                            {!n.isRead ? "Unread" : "Read"}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100 text-left">
                          {n.title}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300 text-left">
                          {n.message}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300 text-left">
                          {n.createdBy?.name || n.createdBy?.email || "System"}
                        </td>
                        <td className="px-4 py-3 text-slate-500 dark:text-slate-400 text-left whitespace-nowrap">
                          {n.createdAt
                            ? new Date(n.createdAt).toLocaleString()
                            : "-"}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {!n.isRead ? (
                            <button
                              onClick={() => markRead(n._id)}
                              className="px-3 py-1 rounded-lg bg-[#0f766e] hover:bg-[#134e4a] text-white text-xs font-semibold transition"
                            >
                              Mark Read
                            </button>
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

export default Notifications;
