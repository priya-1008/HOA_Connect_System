import React, { useEffect, useState, useCallback } from "react";
import { API_BASE_URL } from "../../api/axios";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { Wrench, Paperclip, MessageSquare, Star, X } from "lucide-react";
import HOAHeaderNavbar from "./HOAHeaderNavbar";

const CATEGORIES = ["Plumbing", "Electrical", "Security", "Cleanliness", "Parking", "Other"];
const PRIORITIES = ["Low", "Medium", "High", "Urgent"];

const PRIORITY_BADGE = {
  Low: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  Medium: "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300",
  High: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  Urgent: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300",
};

const Complaints = () => {
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const [filteredComplaints, setFilteredComplaints] = useState([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  const [searchStatus, setSearchStatus] = useState("");
  const [searchCategory, setSearchCategory] = useState("");
  const [searchPriority, setSearchPriority] = useState("");
  const [searchName, setSearchName] = useState("");

  // Manage Ticket Modal State
  const [activeTicket, setActiveTicket] = useState(null);
  const [ticketForm, setTicketForm] = useState({
    status: "Pending",
    priority: "Medium",
    assignedName: "",
    assignedContact: "",
    remark: "",
  });
  const [afterPhotos, setAfterPhotos] = useState([]);
  const [savingTicket, setSavingTicket] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [sendingReply, setSendingReply] = useState(false);

  const token = localStorage.getItem("token");

  const fetchComplaints = useCallback(async () => {
    if (!token) return navigate("/login");
    setLoading(true);
    setError("");
    try {
      const res = await axios.get(`${API_BASE_URL}/hoaadmin/getcomplaints`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = Array.isArray(res.data) ? res.data : [];
      setComplaints(data);
      setFilteredComplaints(data);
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

  useEffect(() => {
    let results = complaints;

    if (searchStatus) results = results.filter((c) => c.status === searchStatus);
    if (searchCategory) results = results.filter((c) => (c.category || "Other") === searchCategory);
    if (searchPriority) results = results.filter((c) => (c.priority || "Medium") === searchPriority);
    if (searchName) {
      results = results.filter((c) =>
        c.user?.name?.toLowerCase().includes(searchName.toLowerCase())
      );
    }

    setFilteredComplaints(results);
  }, [searchStatus, searchCategory, searchPriority, searchName, complaints]);

  const syncTicket = (updated) => {
    setComplaints((prev) => prev.map((c) => (c._id === updated._id ? updated : c)));
    if (activeTicket && activeTicket._id === updated._id) {
      setActiveTicket(updated);
    }
  };

  const handleStatusChange = async (complaintId, newStatus) => {
    if (!token) return navigate("/login");

    setError("");
    setSuccess("");
    setUpdatingId(complaintId);

    try {
      const res = await axios.put(
        `${API_BASE_URL}/hoaadmin/updatecomplaint/${complaintId}`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data?.complaint) syncTicket(res.data.complaint);
      setSuccess(res.data?.message || "Complaint status updated");
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to update complaint status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const openManageModal = (c) => {
    setActiveTicket(c);
    setTicketForm({
      status: c.status || "Pending",
      priority: c.priority || "Medium",
      assignedName: c.assignedTo?.name || "",
      assignedContact: c.assignedTo?.contact || "",
      remark: "",
    });
    setAfterPhotos([]);
    setReplyText("");
  };

  const handleSaveTicket = async (e) => {
    e.preventDefault();
    if (!activeTicket) return;
    setSavingTicket(true);
    setError("");
    setSuccess("");

    try {
      let payload;
      if (afterPhotos.length > 0) {
        const fd = new FormData();
        fd.append("status", ticketForm.status);
        fd.append("priority", ticketForm.priority);
        fd.append("assignedName", ticketForm.assignedName);
        fd.append("assignedContact", ticketForm.assignedContact);
        if (ticketForm.remark.trim()) fd.append("remark", ticketForm.remark.trim());
        afterPhotos.forEach((f) => fd.append("images", f));
        payload = fd;
      } else {
        payload = {
          status: ticketForm.status,
          priority: ticketForm.priority,
          assignedName: ticketForm.assignedName,
          assignedContact: ticketForm.assignedContact,
          ...(ticketForm.remark.trim() ? { remark: ticketForm.remark.trim() } : {}),
        };
      }

      const res = await axios.put(
        `${API_BASE_URL}/hoaadmin/updatecomplaint/${activeTicket._id}`,
        payload,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (res.data?.complaint) syncTicket(res.data.complaint);
      setTicketForm((prev) => ({ ...prev, remark: "" }));
      setAfterPhotos([]);
      setSuccess(res.data?.message || "Ticket updated!");
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to update ticket.");
    } finally {
      setSavingTicket(false);
    }
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!activeTicket || !replyText.trim()) return;
    setSendingReply(true);
    try {
      const res = await axios.post(
        `${API_BASE_URL}/hoaadmin/complaints/${activeTicket._id}/comments`,
        { text: replyText },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data?.complaint) syncTicket(res.data.complaint);
      setReplyText("");
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to post reply.");
    } finally {
      setSendingReply(false);
    }
  };

  return (
    <HOAHeaderNavbar>
      <div className="min-h-full bg-[#f4f7f9] dark:bg-[#0b1220] p-4 sm:p-6 lg:p-8">
        <main className="max-w-7xl mx-auto">
          <section className="w-full bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-5 sm:p-8">
            <h2 className="text-2xl sm:text-3xl font-extrabold mb-6 text-slate-900 dark:text-white tracking-tight">
              Complaints &amp; Maintenance Tickets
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

            {/* FILTERS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
              <input
                type="text"
                placeholder="Search by Resident Name..."
                className="bg-white dark:bg-[#17233b] px-4 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#0f766e] text-slate-900 dark:text-slate-100 outline-none"
                value={searchName}
                onChange={(e) => setSearchName(e.target.value)}
              />
              <select
                className="bg-white dark:bg-[#17233b] px-4 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#0f766e] text-slate-900 dark:text-slate-100 cursor-pointer outline-none"
                value={searchCategory}
                onChange={(e) => setSearchCategory(e.target.value)}
              >
                <option value="">All Categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                className="bg-white dark:bg-[#17233b] px-4 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#0f766e] text-slate-900 dark:text-slate-100 cursor-pointer outline-none"
                value={searchPriority}
                onChange={(e) => setSearchPriority(e.target.value)}
              >
                <option value="">All Priorities</option>
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <select
                className="bg-white dark:bg-[#17233b] px-4 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#0f766e] text-slate-900 dark:text-slate-100 cursor-pointer outline-none"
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
              <table className="min-w-[920px] w-full text-sm">
                <thead>
                  <tr className="bg-[#134e4a] text-white">
                    <th className="p-3.5 font-semibold text-left">Subject</th>
                    <th className="p-3.5 font-semibold text-left">Category</th>
                    <th className="p-3.5 font-semibold text-left">Priority</th>
                    <th className="p-3.5 font-semibold text-left">Raised By</th>
                    <th className="p-3.5 font-semibold text-left">Assigned Staff</th>
                    <th className="p-3.5 font-semibold text-center">Status</th>
                    <th className="p-3.5 font-semibold text-center">Date</th>
                    <th className="p-3.5 font-semibold text-center">Manage</th>
                  </tr>
                </thead>
                <tbody className="align-top divide-y divide-slate-200 dark:divide-slate-800">
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="text-center font-medium py-8 text-slate-500 dark:text-slate-400 italic">
                        Loading...
                      </td>
                    </tr>
                  ) : filteredComplaints.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center font-medium py-8 text-slate-500 dark:text-slate-400 italic">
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
                        <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100 text-left">
                          <div>{c.subject}</div>
                          <div className="text-xs font-normal text-slate-500 dark:text-slate-400 line-clamp-1">
                            {c.description}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          {c.category || "Other"}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              PRIORITY_BADGE[c.priority || "Medium"] || PRIORITY_BADGE.Medium
                            }`}
                          >
                            {c.priority || "Medium"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-700 dark:text-slate-200 text-left">
                          <div>{c.user?.name || "—"}</div>
                          {c.user?.houseNumber && (
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              House {c.user.houseNumber}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                          {c.assignedTo?.name ? (
                            <div>
                              <div className="font-semibold text-slate-800 dark:text-slate-200">
                                {c.assignedTo.name}
                              </div>
                              {c.assignedTo.contact && <div>{c.assignedTo.contact}</div>}
                            </div>
                          ) : (
                            <span className="text-slate-400">Unassigned</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <select
                            value={c.status || "Pending"}
                            onChange={(e) => handleStatusChange(c._id, e.target.value)}
                            disabled={updatingId === c._id}
                            className="w-full min-w-[125px] bg-white dark:bg-[#17233b] text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#0f766e] cursor-pointer"
                          >
                            <option value="Pending">Pending</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Resolved">Resolved</option>
                          </select>
                          {c.feedback?.rating && (
                            <div className="text-xs text-amber-500 font-semibold mt-1">
                              ★ {c.feedback.rating}/5
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-500 dark:text-slate-400 text-center whitespace-nowrap text-xs">
                          {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : ""}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            onClick={() => openManageModal(c)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0f766e] hover:bg-[#134e4a] text-white text-xs font-semibold transition"
                          >
                            <Wrench className="w-3.5 h-3.5" />
                            Manage
                          </button>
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

      {/* ADMIN MANAGE TICKET MODAL */}
      {activeTicket && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-[#134e4a] text-white px-5 py-4 flex items-center justify-between rounded-t-2xl">
              <div className="min-w-0">
                <h3 className="text-lg font-bold truncate">{activeTicket.subject}</h3>
                <div className="text-xs text-teal-100 mt-0.5">
                  Raised by: {activeTicket.user?.name || "Resident"}
                  {activeTicket.user?.houseNumber ? ` (House ${activeTicket.user.houseNumber})` : ""}
                  {" • "}Category: {activeTicket.category || "Other"}
                </div>
              </div>
              <button
                onClick={() => setActiveTicket(null)}
                className="p-1.5 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-6">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#17233b] border border-slate-200 dark:border-slate-700 text-sm text-slate-700 dark:text-slate-200">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Complaint Description
                </div>
                {activeTicket.description}
              </div>

              {/* Update Assignment, Status, Priority & After-Repair Photos */}
              <form onSubmit={handleSaveTicket} className="space-y-4 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Update Status &amp; Staff Assignment
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Status
                    </label>
                    <select
                      value={ticketForm.status}
                      onChange={(e) => setTicketForm({ ...ticketForm, status: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-sm"
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Priority
                    </label>
                    <select
                      value={ticketForm.priority}
                      onChange={(e) => setTicketForm({ ...ticketForm, priority: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-sm"
                    >
                      {PRIORITIES.map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Staff / Vendor Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g., Ramesh (Plumber)"
                      value={ticketForm.assignedName}
                      onChange={(e) => setTicketForm({ ...ticketForm, assignedName: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Staff Contact
                    </label>
                    <input
                      type="text"
                      placeholder="Phone number"
                      value={ticketForm.assignedContact}
                      onChange={(e) => setTicketForm({ ...ticketForm, assignedContact: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-sm"
                    />
                  </div>
                </div>

                <input
                  type="text"
                  placeholder="Optional update note for resident..."
                  value={ticketForm.remark}
                  onChange={(e) => setTicketForm({ ...ticketForm, remark: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-sm"
                />

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer">
                    <Paperclip className="w-4 h-4 text-[#0f766e] dark:text-teal-300" />
                    <span>
                      {afterPhotos.length > 0
                        ? `${afterPhotos.length} after-repair photo(s) ready`
                        : "Upload After-Repair Photos (optional)"}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      className="hidden"
                      onChange={(e) => setAfterPhotos(Array.from(e.target.files || []).slice(0, 4))}
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={savingTicket}
                    className="px-5 py-2 bg-[#0f766e] hover:bg-[#134e4a] text-white rounded-xl text-xs sm:text-sm font-semibold transition disabled:opacity-50"
                  >
                    {savingTicket ? "Saving..." : "Save Ticket Changes"}
                  </button>
                </div>
              </form>

              {/* Photos Gallery */}
              {activeTicket.attachments?.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
                    Photos ({activeTicket.attachments.length})
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {activeTicket.attachments.map((att, idx) => (
                      <a
                        key={idx}
                        href={`${API_BASE_URL}${att.url}`}
                        target="_blank"
                        rel="noreferrer"
                        className="group relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 block"
                      >
                        <img
                          src={`${API_BASE_URL}${att.url}`}
                          alt={att.filename || "attachment"}
                          className="w-full h-24 object-cover group-hover:scale-105 transition"
                        />
                        <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/70 text-white text-[10px] capitalize">
                          {att.stage || "photo"}
                        </span>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Comment Timeline */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5" /> Conversation Timeline ({activeTicket.comments?.length || 0})
                </h4>
                <div className="space-y-2 max-h-48 overflow-y-auto mb-3">
                  {(!activeTicket.comments || activeTicket.comments.length === 0) ? (
                    <p className="text-xs text-slate-400 italic">No comments yet.</p>
                  ) : (
                    activeTicket.comments.map((cm, i) => (
                      <div
                        key={i}
                        className={`p-3 rounded-xl text-xs sm:text-sm border ${
                          cm.authorRole === "admin"
                            ? "bg-teal-50/70 dark:bg-teal-950/30 border-teal-200 dark:border-teal-800"
                            : "bg-slate-50 dark:bg-[#17233b] border-slate-200 dark:border-slate-700"
                        }`}
                      >
                        <div className="flex justify-between items-center text-xs mb-1">
                          <span className="font-bold text-slate-900 dark:text-white">
                            {cm.authorName || cm.authorRole} ({cm.authorRole})
                          </span>
                          <span className="text-slate-400">
                            {cm.createdAt ? new Date(cm.createdAt).toLocaleString() : ""}
                          </span>
                        </div>
                        <p className="text-slate-700 dark:text-slate-200">{cm.text}</p>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={handleSendReply} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Reply to resident..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-sm outline-none focus:ring-2 focus:ring-[#0f766e]"
                  />
                  <button
                    type="submit"
                    disabled={sendingReply}
                    className="px-4 py-2 bg-[#0f766e] hover:bg-[#134e4a] text-white rounded-xl text-xs sm:text-sm font-semibold disabled:opacity-50"
                  >
                    {sendingReply ? "Sending..." : "Reply"}
                  </button>
                </form>
              </div>

              {/* Resident Feedback */}
              {activeTicket.feedback?.rating && (
                <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-sm">
                  <div className="flex items-center gap-1 text-amber-500 font-bold">
                    {Array.from({ length: activeTicket.feedback.rating }).map((_, idx) => (
                      <Star key={idx} className="w-4 h-4 fill-amber-400 text-amber-400" />
                    ))}
                    <span className="ml-2 text-slate-800 dark:text-slate-200">
                      Resident Rating: {activeTicket.feedback.rating} / 5
                    </span>
                  </div>
                  {activeTicket.feedback.comment && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                      "{activeTicket.feedback.comment}"
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </HOAHeaderNavbar>
  );
};

export default Complaints;
