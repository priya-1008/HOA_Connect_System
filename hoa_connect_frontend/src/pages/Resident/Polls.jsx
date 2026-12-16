import React, { useEffect, useState } from "react";
import { API_BASE_URL } from "../../api/axios";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import HOAHeaderNavbar from "./HOAHeaderNavbar";

const Polls = () => {
  const navigate = useNavigate();

  const [polls, setPolls] = useState([]);
  const [selectedOption, setSelectedOption] = useState({});
  const [votedPolls, setVotedPolls] = useState([]);
  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return navigate("/login");

    setLoading(true);

    axios
      .get(`${API_BASE_URL}/resident/getpolls`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        setPolls(res.data || []);
      })
      .catch(() => setError("Failed to load polls"))
      .finally(() => setLoading(false));
  }, [navigate, success]);

  const handleOptionSelect = (pollId, index) => {
    setSelectedOption((prev) => ({ ...prev, [pollId]: index }));
    setError("");
    setSuccess("");
  };

  const submitVote = async (pollId) => {
    const token = localStorage.getItem("token");
    const optionIndex = selectedOption[pollId];

    if (optionIndex === undefined) {
      setError("Please select an option before voting.");
      return;
    }

    try {
      const res = await axios.post(
        `${API_BASE_URL}/resident/votepoll/${pollId}`,
        { optionIndex },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setSuccess(res.data.message);
      setVotedPolls((prev) => [...prev, pollId]);
    } catch (err) {
      setError(err.response?.data?.message || "Error submitting vote");
    }
  };

  return (
    <HOAHeaderNavbar>
      <div className="min-h-full bg-[#f4f7f9] dark:bg-[#0b1220] p-4 sm:p-6 lg:p-8">
        <main className="max-w-7xl mx-auto">
          <section className="w-full bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-5 sm:p-8">
            <h2 className="text-2xl sm:text-3xl font-extrabold mb-6 text-slate-900 dark:text-white tracking-tight">
              Society Polls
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

            {loading && (
              <p className="text-center text-slate-500 dark:text-slate-400 text-sm mb-4">
                Loading polls...
              </p>
            )}

            {/* ROW FORMAT POLLS DISPLAY */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 w-full mt-2">
              {polls.length === 0 && !loading && (
                <p className="text-center font-medium py-8 text-slate-500 dark:text-slate-400 italic lg:col-span-2">
                  No polls found.
                </p>
              )}

              {polls.map((poll) => {
                const isVoted = votedPolls.includes(poll._id);

                return (
                  <div
                    key={poll._id}
                    className="bg-slate-50 dark:bg-[#17233b] rounded-2xl p-5 border border-slate-200 dark:border-slate-700/80 flex flex-col justify-between"
                  >
                    <div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
                        {poll.question}
                      </h3>

                      <div className="space-y-2.5">
                        {poll.options.map((opt, i) => (
                          <label
                            key={i}
                            className="flex items-center p-2.5 rounded-xl bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-700 text-sm sm:text-base cursor-pointer hover:border-[#0f766e]"
                          >
                            <input
                              type="radio"
                              disabled={isVoted}
                              checked={selectedOption[poll._id] === i}
                              onChange={() => handleOptionSelect(poll._id, i)}
                              className="mr-3 h-4 w-4 accent-[#0f766e]"
                            />
                            <span className="font-medium text-slate-800 dark:text-slate-200">
                              {opt.text}
                              <span className="ml-2 text-slate-500 dark:text-slate-400 text-xs">
                                ({opt.votes} votes)
                              </span>
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
                      {!isVoted ? (
                        <button
                          onClick={() => submitVote(poll._id)}
                          className="px-4 py-2 bg-[#0f766e] hover:bg-[#134e4a] text-white text-sm font-semibold rounded-xl transition"
                        >
                          Submit Vote
                        </button>
                      ) : (
                        <span className="text-[#0f766e] dark:text-teal-300 text-sm font-semibold">
                          ✔ You already voted
                        </span>
                      )}

                      <p className="text-slate-500 dark:text-slate-400 text-xs">
                        Created: {new Date(poll.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </main>
      </div>
    </HOAHeaderNavbar>
  );
};

export default Polls;
