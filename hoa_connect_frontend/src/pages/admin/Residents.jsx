import React, { useEffect, useState, useMemo } from "react";
import { API_BASE_URL } from "../../api/axios";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import HOAHeaderNavbar from "./HOAHeaderNavbar";

const APPROVAL_BADGE = {
  approved: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  rejected: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300",
};

const Residents = () => {
  const navigate = useNavigate();

  const [residents, setResidents] = useState([]);
  const [selectedResidents, setSelectedResidents] = useState([]);
  const [form, setForm] = useState({ title: "", message: "" });
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const fetchResidents = () => {
    const token = localStorage.getItem("token");
    axios
      .get(`${API_BASE_URL}/hoaadmin/getresidents`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => setResidents(Array.isArray(res.data) ? res.data : []))
      .catch(() => setError("Could not load residents."));
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return navigate("/login");
    fetchResidents();
  }, [navigate]);

  const pendingResidents = useMemo(
    () => residents.filter((r) => r.approvalStatus === "pending"),
    [residents]
  );

  const filteredResidents = useMemo(() => {
    return residents.filter((r) =>
      r.name?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [searchTerm, residents]);

  const handleApproval = async (residentId, approvalStatus) => {
    const token = localStorage.getItem("token");
    try {
      setUpdatingId(residentId);
      setError("");
      setSuccess("");
      const res = await axios.put(
        `${API_BASE_URL}/hoaadmin/residents/${residentId}/approval`,
        { approvalStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setResidents((prev) =>
        prev.map((r) =>
          r._id === residentId ? { ...r, approvalStatus } : r
        )
      );
      setSuccess(res.data?.message || `Resident ${approvalStatus}`);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to update resident status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCheckboxChange = (id) => {
    setSelectedResidents((prev) =>
      prev.includes(id)
        ? prev.filter((rid) => rid !== id)
        : [...prev, id]
    );
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedResidents(filteredResidents.map((r) => r._id));
    } else {
      setSelectedResidents([]);
    }
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError("");
    setSuccess("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (selectedResidents.length === 0) {
      return setError("Please select at least one resident.");
    }

    const token = localStorage.getItem("token");
    setLoading(true);

    try {
      await axios.post(
        `${API_BASE_URL}/hoaadmin/createnotification`,
        {
          title: form.title,
          message: form.message,
          recipients: selectedResidents,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setSuccess("Notification sent successfully!");
      setForm({ title: "", message: "" });
      setSelectedResidents([]);
    } catch (err) {
      setError(err?.response?.data?.message || "Could not send notification.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <HOAHeaderNavbar>
      <div className="min-h-full bg-[#f4f7f9] dark:bg-[#0b1220] p-4 sm:p-6 lg:p-8">
        <main className="max-w-7xl mx-auto space-y-6">
          {/* Pending Approvals Card (only shown when pending registrations exist) */}
          {pendingResidents.length > 0 && (
            <section className="w-full bg-white dark:bg-[#111a2e] border border-amber-300 dark:border-amber-800/70 rounded-2xl shadow-sm p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2 mb-4">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                  Pending Resident Approvals
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                  {pendingResidents.length} Waiting
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {pendingResidents.map((r) => (
                  <div
                    key={r._id}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-[#17233b] border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="text-sm">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {r.name}{" "}
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 capitalize">
                          ({r.residentType || "owner"})
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300">
                        House {r.houseNumber || "—"} • {r.email} • {r.phoneNo}
                      </div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button
                        disabled={updatingId === r._id}
                        onClick={() => handleApproval(r._id, "approved")}
                        className="px-3 py-1.5 rounded-lg bg-[#0f766e] hover:bg-[#134e4a] text-white text-xs font-semibold transition disabled:opacity-50"
                      >
                        Approve
                      </button>
                      <button
                        disabled={updatingId === r._id}
                        onClick={() => handleApproval(r._id, "rejected")}
                        className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition disabled:opacity-50"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="w-full bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-5 sm:p-8">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mb-6 tracking-tight">
              Notification Details
            </h2>

            <form onSubmit={handleSubmit} className="mb-8 w-full space-y-4">
              <div className="flex flex-col md:flex-row gap-4 w-full">
                <input
                  type="text"
                  name="title"
                  required
                  value={form.title}
                  onChange={handleChange}
                  placeholder="Notification Title"
                  className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 px-4 text-sm sm:text-base bg-white dark:bg-[#17233b] text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0f766e]"
                />
                <input
                  type="text"
                  name="message"
                  required
                  value={form.message}
                  onChange={handleChange}
                  placeholder="Notification Message"
                  className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 px-4 text-sm sm:text-base bg-white dark:bg-[#17233b] text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0f766e]"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full sm:w-auto text-sm sm:text-base py-2.5 px-6 bg-[#0f766e] hover:bg-[#134e4a] text-white rounded-xl font-semibold transition shadow-sm"
                >
                  {loading ? "Sending..." : "SEND NOTIFICATION"}
                </button>
              </div>
            </form>

            {error && (
              <div className="mb-4 px-4 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 text-center text-sm font-semibold">
                {error}
              </div>
            )}
            {success && (
              <div className="mb-4 px-4 py-2.5 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-[#0f766e] dark:text-teal-300 border border-teal-200 dark:border-teal-800 text-center text-sm font-semibold">
                {success}
              </div>
            )}

            <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center my-6 gap-4">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                Resident Details
              </h2>

              <div className="relative w-full sm:w-72">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-4 w-4 text-slate-400" />
                </span>
                <input
                  type="text"
                  placeholder="Search by name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-[#0f766e]"
                />
              </div>
            </div>

            <div className="w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="min-w-[800px] w-full text-sm">
                <thead>
                  <tr className="bg-[#134e4a] text-white">
                    <th className="p-3.5 text-left font-semibold">Name</th>
                    <th className="p-3.5 text-left font-semibold">Email</th>
                    <th className="p-3.5 text-left font-semibold">Phone</th>
                    <th className="p-3.5 text-left font-semibold">House Number</th>
                    <th className="p-3.5 text-left font-semibold">Type</th>
                    <th className="p-3.5 text-left font-semibold">Status</th>
                    <th className="p-3.5 text-center font-semibold">
                      <div className="flex items-center justify-center gap-2">
                        <input
                          type="checkbox"
                          onChange={handleSelectAll}
                          checked={
                            filteredResidents.length > 0 &&
                            selectedResidents.length === filteredResidents.length
                          }
                          className="w-4 h-4 accent-[#0d9488] cursor-pointer"
                        />
                        <span>Select All</span>
                      </div>
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredResidents.length > 0 ? (
                    filteredResidents.map((r, idx) => {
                      const status = r.approvalStatus || "approved";
                      return (
                        <tr
                          key={r._id}
                          className={`transition-colors ${
                            idx % 2 === 0
                              ? "bg-white dark:bg-[#111a2e]"
                              : "bg-slate-50/70 dark:bg-[#17233b]/60"
                          } hover:bg-teal-50/60 dark:hover:bg-slate-800/70`}
                        >
                          <td className="px-4 py-3 text-slate-900 dark:text-slate-100 font-semibold">{r.name}</td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{r.email}</td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{r.phoneNo}</td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{r.houseNumber}</td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-300 capitalize">
                            {r.residentType || "owner"}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                                APPROVAL_BADGE[status] || APPROVAL_BADGE.approved
                              }`}
                            >
                              {status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={selectedResidents.includes(r._id)}
                              onChange={() => handleCheckboxChange(r._id)}
                              className="w-4 h-4 accent-[#0f766e] cursor-pointer"
                            />
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="7" className="px-4 py-8 text-center text-slate-500 dark:text-slate-400 italic">
                        No residents found matching "{searchTerm}"
                      </td>
                    </tr>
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

export default Residents;
