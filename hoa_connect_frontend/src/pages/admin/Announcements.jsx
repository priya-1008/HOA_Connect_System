/* --- SAME IMPORTS & LOGIC --- */
import { API_BASE_URL } from "../../api/axios";
import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import HOAHeaderNavbar from "./HOAHeaderNavbar";

const Announcement = () => {
  const navigate = useNavigate();
  const [announcements, setAnnouncements] = useState([]);
  const [form, setForm] = useState({ title: "", description: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(false);

  const token = localStorage.getItem("token");

  const authConfig = {
    headers: { Authorization: `Bearer ${token}` },
  };

  const fetchAnnouncements = useCallback(async () => {
    if (!token) return;
    setInitialLoading(true);
    try {
      const res = await axios.get(
        `${API_BASE_URL}/hoaadmin/getannouncements`,
        authConfig
      );
      const list = Array.isArray(res.data)
        ? res.data
        : res.data?.announcements || [];
      setAnnouncements(list);
      setError("");
    } catch (err) {
      console.error(err);
      setError(
        err?.response?.data?.message || "Could not load announcements."
      );
      setAnnouncements([]);
    } finally {
      setInitialLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    fetchAnnouncements();
  }, [token, navigate, fetchAnnouncements]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError("");
    setSuccess("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
      navigate("/login");
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post(
        `${API_BASE_URL}/hoaadmin/postannounce`,
        form,
        authConfig
      );
      setSuccess(res.data.message || "Announcement created");
      setForm({ title: "", description: "" });
      await fetchAnnouncements();
    } catch (err) {
      console.error(err);
      setError(
        err?.response?.data?.message || "Failed to create announcement."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <HOAHeaderNavbar>
      <div className="min-h-full bg-[#f4f7f9] dark:bg-[#0b1220] p-4 sm:p-6 lg:p-8">
        <main className="max-w-7xl mx-auto">
          <section className="w-full bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-5 sm:p-8">
            <h2 className="text-2xl sm:text-3xl font-extrabold mb-6 text-slate-900 dark:text-white tracking-tight">
              Announcements
            </h2>

            {/* FORM */}
            <form onSubmit={handleSubmit} className="flex flex-col mb-8 w-full gap-4">
              <div className="flex flex-col md:flex-row gap-4 w-full">
                <input
                  type="text"
                  name="title"
                  maxLength={50}
                  required
                  className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 px-4 text-sm sm:text-base font-medium bg-white dark:bg-[#17233b] text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0f766e]"
                  placeholder="Title"
                  onChange={handleChange}
                  value={form.title}
                />
                <textarea
                  name="description"
                  maxLength={500}
                  required
                  rows={1}
                  className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 px-4 text-sm sm:text-base bg-white dark:bg-[#17233b] text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0f766e]"
                  placeholder="Description"
                  onChange={handleChange}
                  value={form.description}
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full sm:w-auto text-sm sm:text-base py-2.5 px-6 bg-[#0f766e] hover:bg-[#134e4a] text-white rounded-xl font-semibold transition shadow-sm"
                >
                  {loading ? "Posting..." : "POST"}
                </button>
              </div>
            </form>

            {(error || success) && (
              <div
                className={`mb-5 px-4 py-2.5 rounded-xl text-center font-semibold text-sm ${
                  error
                    ? "bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800"
                    : "bg-teal-50 dark:bg-teal-950/50 text-[#0f766e] dark:text-teal-300 border border-teal-200 dark:border-teal-800"
                }`}
              >
                {error || success}
              </div>
            )}

            {/* â­ UPDATED TABLE (MATCHING RESIDENTS PAGE CSS) â­ */}
            <div className="w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="min-w-[640px] w-full text-sm">
                <thead>
                  <tr className="bg-[#134e4a] dark:bg-[#0d1526] text-white">
                    <th className="p-3.5 font-semibold text-left">Title</th>
                    <th className="p-3.5 font-semibold text-left">Description</th>
                    <th className="p-3.5 font-semibold text-left">Posted By</th>
                    <th className="p-3.5 font-semibold text-left">Date</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {initialLoading ? (
                    <tr>
                      <td colSpan={4} className="text-center py-8 text-slate-500 dark:text-slate-400 italic">
                        Loading...
                      </td>
                    </tr>
                  ) : announcements.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center py-8 text-slate-500 dark:text-slate-400 italic">
                        No announcements found.
                      </td>
                    </tr>
                  ) : (
                    announcements.map((a, idx) => (
                      <tr
                        key={a._id}
                        className={`transition-colors ${
                          idx % 2 === 0
                            ? "bg-white dark:bg-[#111a2e]"
                            : "bg-slate-50/70 dark:bg-[#17233b]/60"
                        } hover:bg-teal-50/60 dark:hover:bg-slate-800/70`}
                      >
                        <td className="px-4 py-3 text-slate-900 dark:text-slate-100 font-semibold">{a.title}</td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{a.description}</td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          {a.createdBy
                            ? `${a.createdBy.name} (${a.createdBy.email})`
                            : "N/A"}
                        </td>
                        <td className="px-4 py-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {a.createdAt
                            ? new Date(a.createdAt).toLocaleString()
                            : ""}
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

export default Announcement;
