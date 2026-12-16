import React, { useEffect, useState } from "react";
import { API_BASE_URL } from "../../api/axios";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import HOAHeaderNavbar from "./HOAHeaderNavbar";

const Polls = () => {
  const navigate = useNavigate();
  const [polls, setPolls] = useState([]);
  const [form, setForm] = useState({
    question: "",
    option1: "",
    option2: "",
    option3: "",
    option4: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  // Fetch polls
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return navigate("/login");
    setLoading(true);

    axios
      .get(`${API_BASE_URL}/hoaadmin/getpolls`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => setPolls(res.data || []))
      .catch(() => setError("Could not load polls."))
      .finally(() => setLoading(false));
  }, [navigate, success]);

  // Input change
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError("");
    setSuccess("");
  };

  // Submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    const { question, option1, option2, option3, option4 } = form;

    const options = [option1, option2, option3, option4].filter(
      (o) => o && o.trim() !== ""
    );

    if (!question.trim()) {
      setError("Question is required.");
      return;
    }
    if (options.length < 2) {
      setError("Please provide at least two options.");
      return;
    }

    const token = localStorage.getItem("token");
    setLoading(true);

    try {
      await axios.post(
        `${API_BASE_URL}/hoaadmin/addpoll`,
        { question, options },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setSuccess("Poll created successfully.");
      setForm({
        question: "",
        option1: "",
        option2: "",
        option3: "",
        option4: "",
      });
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to create poll.");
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
              Polls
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

            {/* POLL FORM */}
            <form onSubmit={handleSubmit} className="mb-8 w-full space-y-4">
              <input
                type="text"
                name="question"
                required
                maxLength={100}
                placeholder="Poll Question"
                value={form.question}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 px-4 text-sm sm:text-base font-medium bg-white dark:bg-[#17233b] text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0f766e]"
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  name="option1"
                  required
                  placeholder="Option 1"
                  value={form.option1}
                  onChange={handleChange}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 px-4 text-sm sm:text-base bg-white dark:bg-[#17233b] text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0f766e]"
                />

                <input
                  type="text"
                  name="option2"
                  required
                  placeholder="Option 2"
                  value={form.option2}
                  onChange={handleChange}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 px-4 text-sm sm:text-base bg-white dark:bg-[#17233b] text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0f766e]"
                />

                <input
                  type="text"
                  name="option3"
                  placeholder="Option 3 (optional)"
                  value={form.option3}
                  onChange={handleChange}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 px-4 text-sm sm:text-base bg-white dark:bg-[#17233b] text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0f766e]"
                />

                <input
                  type="text"
                  name="option4"
                  placeholder="Option 4 (optional)"
                  value={form.option4}
                  onChange={handleChange}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 px-4 text-sm sm:text-base bg-white dark:bg-[#17233b] text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0f766e]"
                />
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full sm:w-auto text-sm sm:text-base py-2.5 px-6 bg-[#0f766e] hover:bg-[#134e4a] text-white rounded-xl font-semibold transition disabled:opacity-70 shadow-sm"
                >
                  {loading ? "Saving..." : "CREATE POLL"}
                </button>
              </div>
            </form>

            {/* POLLS TABLE */}
            <div className="w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="min-w-[600px] w-full text-sm">
                <thead>
                  <tr className="bg-[#134e4a] dark:bg-[#0d1526] text-white">
                    <th className="p-3.5 text-left font-semibold">Question</th>
                    <th className="p-3.5 text-left font-semibold">Options</th>
                    <th className="p-3.5 text-left font-semibold">Created At</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {polls.length === 0 ? (
                    <tr>
                      <td
                        colSpan={3}
                        className="text-center font-medium py-8 text-slate-500 dark:text-slate-400 italic"
                      >
                        No polls found.
                      </td>
                    </tr>
                  ) : (
                    polls.map((poll, index) => (
                      <tr
                        key={poll._id}
                        className={`transition-colors ${
                          index % 2 === 0
                            ? "bg-white dark:bg-[#111a2e]"
                            : "bg-slate-50/70 dark:bg-[#17233b]/60"
                        } hover:bg-teal-50/60 dark:hover:bg-slate-800/70`}
                      >
                        <td className="px-4 py-3 text-slate-900 dark:text-slate-100 font-semibold">
                          {poll.question}
                        </td>

                        <td className="px-4 py-3 text-slate-700 dark:text-slate-200">
                          <ul className="list-disc list-inside space-y-1">
                            {poll.options?.map((opt) => (
                              <li key={opt._id}>
                                {opt.text}{" "}
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                  ({opt.votes} votes)
                                </span>
                              </li>
                            ))}
                          </ul>
                        </td>

                        <td className="px-4 py-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {poll.createdAt
                            ? new Date(poll.createdAt).toLocaleString()
                            : "-"}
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

export default Polls;
