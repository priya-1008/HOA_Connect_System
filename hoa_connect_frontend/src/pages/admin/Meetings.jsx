import React, { useEffect, useState } from "react";
import { API_BASE_URL } from "../../api/axios";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import HOAHeaderNavbar from "./HOAHeaderNavbar";

const Meetings = () => {
  const navigate = useNavigate();

  const [meetings, setMeetings] = useState([]);
  const [form, setForm] = useState({
    title: "",
    agenda: "",
    location: "",
    meetingDate: "",
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  // FETCH MEETINGS
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return navigate("/login");

    setLoading(true);
    axios
      .get(`${API_BASE_URL}/hoaadmin/getmeetings`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => setMeetings(res.data || []))
      .catch(() => setError("Could not load meetings."))
      .finally(() => setLoading(false));
  }, [navigate, success]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError("");
    setSuccess("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("token");
    if (!token) return navigate("/login");

    setLoading(true);
    try {
      await axios.post(`${API_BASE_URL}/hoaadmin/addmeeting`, form, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setSuccess("Meeting created successfully.");
      setForm({
        title: "",
        agenda: "",
        location: "",
        meetingDate: "",
      });
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to create meeting.");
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
              Meetings
            </h2>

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

            {/* FORM */}
            <form
              onSubmit={handleSubmit}
              className="flex flex-col mb-8 w-full gap-4"
            >
              <div className="flex flex-col md:flex-row gap-4">
                <input
                  type="text"
                  name="title"
                  placeholder="Meeting Title"
                  maxLength={80}
                  required
                  value={form.title}
                  onChange={handleChange}
                  className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 px-4 text-sm sm:text-base font-medium bg-white dark:bg-[#17233b] text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0f766e]"
                />

                <input
                  type="text"
                  name="agenda"
                  placeholder="Agenda"
                  maxLength={300}
                  required
                  value={form.agenda}
                  onChange={handleChange}
                  className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 px-4 text-sm sm:text-base bg-white dark:bg-[#17233b] text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0f766e]"
                />
              </div>

              <div className="flex flex-col md:flex-row gap-4">
                <input
                  type="text"
                  name="location"
                  placeholder="Meeting Location"
                  maxLength={300}
                  required
                  value={form.location}
                  onChange={handleChange}
                  className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 px-4 text-sm sm:text-base bg-white dark:bg-[#17233b] text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0f766e]"
                />

                <input
                  type="datetime-local"
                  name="meetingDate"
                  required
                  value={form.meetingDate}
                  onChange={handleChange}
                  className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 px-4 text-sm sm:text-base bg-white dark:bg-[#17233b] text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0f766e]"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full sm:w-auto px-6 py-2.5 text-sm sm:text-base bg-[#0f766e] hover:bg-[#134e4a] text-white rounded-xl font-semibold disabled:opacity-70 transition shadow-sm"
                >
                  {loading ? "Saving..." : "SUBMIT"}
                </button>
              </div>
            </form>

            {/* MEETINGS TABLE */}
            <div className="w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="min-w-[640px] w-full text-sm">
                <thead>
                  <tr className="bg-[#134e4a] dark:bg-[#0d1526] text-white">
                    <th className="p-3.5 text-left font-semibold">Title</th>
                    <th className="p-3.5 text-left font-semibold">Agenda</th>
                    <th className="p-3.5 text-left font-semibold">Location</th>
                    <th className="p-3.5 text-left font-semibold">Date & Time</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {loading && meetings.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="text-center font-medium py-8 text-slate-500 dark:text-slate-400 italic"
                      >
                        Loading...
                      </td>
                    </tr>
                  ) : meetings.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="text-center font-medium py-8 text-slate-500 dark:text-slate-400 italic"
                      >
                        No meetings found.
                      </td>
                    </tr>
                  ) : (
                    meetings.map((meeting, index) => (
                      <tr
                        key={meeting._id}
                        className={`transition-colors ${
                          index % 2 === 0
                            ? "bg-white dark:bg-[#111a2e]"
                            : "bg-slate-50/70 dark:bg-[#17233b]/60"
                        } hover:bg-teal-50/60 dark:hover:bg-slate-800/70`}
                      >
                        <td className="px-4 py-3 text-slate-900 dark:text-slate-100 font-semibold">
                          {meeting.title}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          {meeting.agenda || meeting.description}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          {meeting.location}
                        </td>
                        <td className="px-4 py-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {meeting.meetingDate
                            ? new Date(meeting.meetingDate).toLocaleString()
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

export default Meetings;
