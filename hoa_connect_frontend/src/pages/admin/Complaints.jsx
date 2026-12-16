import React, { useEffect, useState, useCallback } from "react";
import { API_BASE_URL } from "../../api/axios";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import HOAHeaderNavbar from "./HOAHeaderNavbar";

const Complaints = () => {
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const [filteredComplaints, setFilteredComplaints] = useState([]); // State for filtered results
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  // Search States
  const [searchStatus, setSearchStatus] = useState("");
  const [searchName, setSearchName] = useState("");

  const token = localStorage.getItem("token");

  const authConfig = {
    headers: { Authorization: `Bearer ${token}` },
  };

  const fetchComplaints = useCallback(async () => {
    if (!token) return navigate("/login");
    setLoading(true);
    setError("");
    try {
      const res = await axios.get(
        `${API_BASE_URL}/hoaadmin/getcomplaints`,
        authConfig
      );
      const data = Array.isArray(res.data) ? res.data : [];
      setComplaints(data);
      setFilteredComplaints(data); // Initialize filtered data
    } catch (err) {
      console.error(err);
      setError("Could not load complaints.");
      setComplaints([]);
    } finally {
      setLoading(false);
    }
  }, [navigate, token]);

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    fetchComplaints();
  }, [token, navigate, fetchComplaints]);

  // ðŸ” Real-time Search Logic
  useEffect(() => {
    let results = complaints;

    if (searchStatus) {
      results = results.filter((c) => c.status === searchStatus);
    }

    if (searchName) {
      results = results.filter((c) =>
        c.user?.name?.toLowerCase().includes(searchName.toLowerCase())
      );
    }

    setFilteredComplaints(results);
  }, [searchStatus, searchName, complaints]);

  const handleStatusChange = async (complaintId, newStatus) => {
    if (!token) return navigate("/login");

    setError("");
    setSuccess("");
    setUpdatingId(complaintId);

    try {
      const res = await axios.put(
        `${API_BASE_URL}/hoaadmin/updatecomplaint/${complaintId}`,
        { status: newStatus },
        authConfig
      );

      const updated = res.data?.complaint || null;
      setComplaints((prev) =>
        prev.map((c) => (c._id === complaintId ? { ...c, ...updated } : c))
      );
      setSuccess(res.data?.message || "Complaint status updated");
    } catch (err) {
      console.error(err);
      setError(
        err?.response?.data?.message || "Failed to update complaint status."
      );
    } finally {
      setUpdatingId(null);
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

            {/* ðŸ” SEARCH INPUTS */}
            <div className="flex flex-col sm:flex-row gap-3 mb-6">
              <input
                type="text"
                placeholder="Search by Resident Name..."
                className="w-full sm:flex-1 bg-white dark:bg-[#17233b] px-4 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#0f766e] text-slate-900 dark:text-slate-100 outline-none"
                value={searchName}
                onChange={(e) => setSearchName(e.target.value)}
              />
              <select
                className="w-full sm:w-56 bg-white dark:bg-[#17233b] px-4 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#0f766e] text-slate-900 dark:text-slate-100 cursor-pointer outline-none"
                value={searchStatus}
                onChange={(e) => setSearchStatus(e.target.value)}
              >
                <option value="">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
              </select>
            </div>

            {/* TABLE */}
            <div className="w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="min-w-[680px] w-full text-sm">
                <thead>
                  <tr className="bg-[#134e4a] dark:bg-[#0d1526] text-white">
                    <th className="p-3.5 font-semibold text-left">Subject</th>
                    <th className="p-3.5 font-semibold text-left">Description</th>
                    <th className="p-3.5 font-semibold text-left">Raised By</th>
                    <th className="p-3.5 font-semibold text-center">Status</th>
                    <th className="p-3.5 font-semibold text-center">Date</th>
                  </tr>
                </thead>
                <tbody className="align-top divide-y divide-slate-200 dark:divide-slate-800">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="text-center font-medium py-8 text-slate-500 dark:text-slate-400 italic">
                        Loading...
                      </td>
                    </tr>
                  ) : filteredComplaints.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center font-medium py-8 text-slate-500 dark:text-slate-400 italic">
                        No complaints found.
                      </td>
                    </tr>
                  ) : (
                    filteredComplaints.map((c, index) => (
                      <tr
                        key={c._id}
                        className={`transition-colors ${
                          index % 2 === 0
                            ? "bg-white dark:bg-[#111a2e]"
                            : "bg-slate-50/70 dark:bg-[#17233b]/60"
                        } hover:bg-teal-50/60 dark:hover:bg-slate-800/70`}
                      >
                        <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100 text-left">{c.subject}</td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300 break-words">{c.description}</td>
                        <td className="px-4 py-3 text-slate-700 dark:text-slate-200 text-left">{c.user?.name}</td>
                        <td className="px-4 py-3 text-center">
                          <select
                            value={c.status || "Pending"}
                            onChange={(e) => handleStatusChange(c._id, e.target.value)}
                            disabled={updatingId === c._id}
                            className="w-full min-w-[130px] bg-white dark:bg-[#17233b] text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e] cursor-pointer"
                          >
                            <option value="Pending">Pending</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Resolved">Resolved</option>
                          </select>
                        </td>
                        <td className="px-4 py-3 text-slate-500 dark:text-slate-400 text-center whitespace-nowrap">
                          {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : ""}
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

export default Complaints;