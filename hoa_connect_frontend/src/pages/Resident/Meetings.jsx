import React, { useEffect, useState } from "react";
import { API_BASE_URL } from "../../api/axios";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import HOAHeaderNavbar from "./HOAHeaderNavbar";

const Meetings = () => {
  const navigate = useNavigate();
  const [meetings, setMeetings] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return navigate("/login");

    setLoading(true);
    axios
      .get(`${API_BASE_URL}/resident/getmeetingbyresident`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        const sortedMeetings = (res.data || []).sort(
          (a, b) => new Date(b.meetingDate) - new Date(a.meetingDate)
        );
        setMeetings(sortedMeetings);
        setError("");
      })
      .catch(() => setError("Could not load meetings."))
      .finally(() => setLoading(false));
  }, [navigate]);

  return (
    <HOAHeaderNavbar>
      <div className="min-h-full bg-[#f4f7f9] dark:bg-[#0b1220] p-4 sm:p-6 lg:p-8">
        <main className="max-w-7xl mx-auto">
          <section className="w-full bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-5 sm:p-8">
            <h2 className="text-2xl sm:text-3xl font-extrabold mb-6 text-slate-900 dark:text-white tracking-tight">
              Meetings
            </h2>

            {error && (
              <p className="mb-5 px-4 py-2.5 rounded-xl text-center bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 font-semibold text-sm">
                {error}
              </p>
            )}

            {loading && meetings.length === 0 && (
              <p className="text-center text-slate-500 dark:text-slate-400 text-sm mb-4">
                Loading meetings...
              </p>
            )}

            {/* TABLE */}
            <div className="w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="min-w-[600px] w-full text-sm">
                <thead>
                  <tr className="bg-[#134e4a] dark:bg-[#0d1526] text-white">
                    <th className="p-3.5 text-left font-semibold">Title</th>
                    <th className="p-3.5 text-left font-semibold">Agenda</th>
                    <th className="p-3.5 text-left font-semibold">Location</th>
                    <th className="p-3.5 text-left font-semibold">Date & Time</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {meetings.length === 0 && !loading && (
                    <tr>
                      <td
                        colSpan={4}
                        className="text-center font-medium py-8 text-slate-500 dark:text-slate-400 italic"
                      >
                        No meetings found.
                      </td>
                    </tr>
                  )}

                  {meetings.map((meeting, index) => (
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

export default Meetings;
