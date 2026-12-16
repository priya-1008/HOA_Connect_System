import React, { useEffect, useState } from "react";
import { API_BASE_URL } from "../../api/axios";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import HOAHeaderNavbar from "./HOAHeaderNavbar";

const Complaints = () => {
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const [form, setForm] = useState({ subject: "", description: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  // DD/MM/YYYY, hh:mm:ss AM/PM
  const formatDateTime = (dateStr) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    const time = d.toLocaleTimeString("en-US", {
      hour12: true,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    return `${day}/${month}/${year}, ${time}`;
  };

  // Fetch my complaints
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return navigate("/login");

    setLoading(true);
    axios
      .get(`${API_BASE_URL}/resident/getmycomplaint`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        // backend: { success, complaint: [ ... ] }
        setComplaints(res.data.complaint || []);
      })
      .catch(() => setError("Could not load complaints."))
      .finally(() => setLoading(false));
  }, [navigate, success]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError("");
    setSuccess("");
  };

  // Submit new complaint (status will be "Pending" by default in model)
  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("token");
    setLoading(true);
    try {
      const res = await axios.post(
        `${API_BASE_URL}/resident/submitcomplaint`,
        {
          subject: form.subject,
          description: form.description,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setSuccess(res.data.message || "Complaint submitted successfully.");
      setForm({ subject: "", description: "" });

      // Add newly created complaint at top
      if (res.data.complaint) {
        setComplaints((prev) => [res.data.complaint, ...prev]);
      }
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to submit complaint.");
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
              Complaints
            </h2>

            {/* FORM */}
            <form
              onSubmit={handleSubmit}
              className="flex flex-col mb-8 w-full gap-4"
            >
              <div className="flex flex-col md:flex-row gap-4 w-full">
                <input
                  type="text"
                  name="subject"
                  maxLength={100}
                  required
                  className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 px-4 text-sm sm:text-base font-medium bg-white dark:bg-[#17233b] text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0f766e]"
                  placeholder="Subject"
                  onChange={handleChange}
                  value={form.subject}
                />
                <textarea
                  name="description"
                  maxLength={500}
                  required
                  rows={1}
                  className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 px-4 text-sm sm:text-base bg-white dark:bg-[#17233b] text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0f766e]"
                  style={{ resize: "vertical" }}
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
                  {loading ? "Submitting..." : "SUBMIT"}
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

            {/* COMPLAINTS TABLE */}
            <div className="w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="min-w-[600px] w-full text-sm">
                <thead>
                  <tr className="bg-[#134e4a] dark:bg-[#0d1526] text-white">
                    <th className="p-3.5 font-semibold text-left">Subject</th>
                    <th className="p-3.5 font-semibold text-left">
                      Description
                    </th>
                    <th className="p-3.5 font-semibold text-left">Status</th>
                    <th className="p-3.5 font-semibold text-left">Date</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {complaints.length === 0 && (
                    <tr>
                      <td
                        colSpan={4}
                        className="text-center font-medium py-8 text-slate-500 dark:text-slate-400 italic"
                      >
                        No complaints found.
                      </td>
                    </tr>
                  )}

                  {complaints.map((c, index) => (
                    <tr
                      key={c._id}
                      className={`transition-colors ${
                        index % 2 === 0
                          ? "bg-white dark:bg-[#111a2e]"
                          : "bg-slate-50/70 dark:bg-[#17233b]/60"
                      } hover:bg-teal-50/60 dark:hover:bg-slate-800/70`}
                    >
                      <td className="px-4 py-3 text-slate-900 dark:text-slate-100 font-semibold">{c.subject}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {c.description}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            c.status === "Resolved"
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : c.status === "In Progress"
                              ? "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                              : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          {c.status || "Pending"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {formatDateTime(c.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>
    </HOAHeaderNavbar>
  );
};

export default Complaints;
