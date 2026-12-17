import React, { useEffect, useState, useCallback } from "react";
import { API_BASE_URL } from "../../api/axios";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { Star, Paperclip, MessageSquare, X } from "lucide-react";
import HOAHeaderNavbar from "./HOAHeaderNavbar";

const CATEGORIES = ["Plumbing", "Electrical", "Security", "Cleanliness", "Parking", "Other"];
const PRIORITIES = ["Low", "Medium", "High", "Urgent"];

const PRIORITY_BADGE = {
  Low: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  Medium: "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300",
  High: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  Urgent: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300",
};

const STATUS_BADGE = {
  Resolved: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  "In Progress": "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
  Pending: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
};

const Complaints = () => {
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const [form, setForm] = useState({
    subject: "",
    description: "",
    category: "Other",
    priority: "Medium",
  });
  const [images, setImages] = useState([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  // Ticket modal state
  const [activeTicket, setActiveTicket] = useState(null);
  const [commentText, setCommentText] = useState("");
  const [commentImages, setCommentImages] = useState([]);
  const [commenting, setCommenting] = useState(false);
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState("");
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  const formatDateTime = (dateStr) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    return d.toLocaleString("en-IN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const fetchComplaints = useCallback(() => {
    const token = localStorage.getItem("token");
    if (!token) return navigate("/login");

    setLoading(true);
    axios
      .get(`${API_BASE_URL}/resident/getmycomplaint`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        const list = res.data.complaint || [];
        setComplaints(list);
        if (activeTicket) {
          const refreshed = list.find((c) => c._id === activeTicket._id);
          if (refreshed) setActiveTicket(refreshed);
        }
      })
      .catch(() => setError("Could not load complaints."))
      .finally(() => setLoading(false));
  }, [navigate, activeTicket]);

  useEffect(() => {
    fetchComplaints();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError("");
    setSuccess("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("token");
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      let payload;
      const headers = { Authorization: `Bearer ${token}` };

      if (images.length > 0) {
        const fd = new FormData();
        fd.append("subject", form.subject);
        fd.append("description", form.description);
        fd.append("category", form.category);
        fd.append("priority", form.priority);
        images.forEach((file) => fd.append("images", file));
        payload = fd;
      } else {
        payload = {
          subject: form.subject,
          description: form.description,
          category: form.category,
          priority: form.priority,
        };
      }

      const res = await axios.post(`${API_BASE_URL}/resident/submitcomplaint`, payload, {
        headers,
      });

      setSuccess(res.data.message || "Complaint submitted successfully.");
      setForm({ subject: "", description: "", category: "Other", priority: "Medium" });
      setImages([]);

      if (res.data.complaint) {
        setComplaints((prev) => [res.data.complaint, ...prev]);
      }
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to submit complaint.");
    } finally {
      setLoading(false);
    }
  };

  const syncTicketInList = (updated) => {
    setActiveTicket(updated);
    setComplaints((prev) => prev.map((c) => (c._id === updated._id ? updated : c)));
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!activeTicket) return;
    if (!commentText.trim() && commentImages.length === 0) return;

    const token = localStorage.getItem("token");
    setCommenting(true);
    try {
      let payload;
      if (commentImages.length > 0) {
        const fd = new FormData();
        fd.append("text", commentText);
        commentImages.forEach((f) => fd.append("images", f));
        payload = fd;
      } else {
        payload = { text: commentText };
      }

      const res = await axios.post(
        `${API_BASE_URL}/resident/complaints/${activeTicket._id}/comments`,
        payload,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (res.data?.complaint) {
        syncTicketInList(res.data.complaint);
      }
      setCommentText("");
      setCommentImages([]);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to add update.");
    } finally {
      setCommenting(false);
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    if (!activeTicket) return;
    const token = localStorage.getItem("token");
    setSubmittingFeedback(true);

    try {
      const res = await axios.put(
        `${API_BASE_URL}/resident/complaints/${activeTicket._id}/feedback`,
        { rating: feedbackRating, comment: feedbackComment },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data?.complaint) {
        syncTicketInList(res.data.complaint);
      }
      setFeedbackComment("");
      setSuccess(res.data?.message || "Feedback submitted!");
    } catch (err) {
      setError(err?.response?.data?.message || "Could not submit feedback.");
    } finally {
      setSubmittingFeedback(false);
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

            {/* FORM */}
            <form onSubmit={handleSubmit} className="flex flex-col mb-8 w-full gap-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 w-full">
                <input
                  type="text"
                  name="subject"
                  maxLength={100}
                  required
                  className="md:col-span-2 rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 px-4 text-sm sm:text-base font-medium bg-white dark:bg-[#17233b] text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0f766e]"
                  placeholder="Subject"
                  onChange={handleChange}
                  value={form.subject}
                />

                <select
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 px-4 text-sm sm:text-base bg-white dark:bg-[#17233b] text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0f766e]"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      Category: {cat}
                    </option>
                  ))}
                </select>

                <select
                  name="priority"
                  value={form.priority}
                  onChange={handleChange}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 px-4 text-sm sm:text-base bg-white dark:bg-[#17233b] text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0f766e]"
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      Priority: {p}
                    </option>
                  ))}
                </select>
              </div>

              <textarea
                name="description"
                maxLength={500}
                required
                rows={2}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 px-4 text-sm sm:text-base bg-white dark:bg-[#17233b] text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0f766e]"
                placeholder="Describe the issue..."
                onChange={handleChange}
                value={form.description}
              />

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-[#17233b] text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer hover:border-[#0f766e]">
                  <Paperclip className="w-4 h-4 text-[#0f766e] dark:text-teal-300" />
                  <span>
                    {images.length > 0
                      ? `${images.length} photo(s) selected`
                      : "Attach Photos (Before Repair, max 4)"}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    className="hidden"
                    onChange={(e) => setImages(Array.from(e.target.files || []).slice(0, 4))}
                  />
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full sm:w-auto text-sm sm:text-base py-2.5 px-6 bg-[#0f766e] hover:bg-[#134e4a] text-white rounded-xl font-semibold transition shadow-sm disabled:opacity-60"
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
              <table className="min-w-[780px] w-full text-sm">
                <thead>
                  <tr className="bg-[#134e4a] text-white">
                    <th className="p-3.5 font-semibold text-left">Subject</th>
                    <th className="p-3.5 font-semibold text-left">Category</th>
                    <th className="p-3.5 font-semibold text-left">Priority</th>
                    <th className="p-3.5 font-semibold text-left">Assigned Staff</th>
                    <th className="p-3.5 font-semibold text-left">Status</th>
                    <th className="p-3.5 font-semibold text-left">Date</th>
                    <th className="p-3.5 font-semibold text-center">Timeline</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {complaints.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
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
                      <td className="px-4 py-3 text-slate-900 dark:text-slate-100 font-semibold">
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
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            STATUS_BADGE[c.status || "Pending"] || STATUS_BADGE.Pending
                          }`}
                        >
                          {c.status || "Pending"}
                        </span>
                        {c.feedback?.rating && (
                          <div className="text-xs text-amber-500 font-semibold mt-1">
                            ★ {c.feedback.rating}/5
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400 whitespace-nowrap text-xs">
                        {formatDateTime(c.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => {
                            setActiveTicket(c);
                            setCommentText("");
                            setCommentImages([]);
                            setFeedbackRating(c.feedback?.rating || 5);
                            setFeedbackComment(c.feedback?.comment || "");
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0f766e] hover:bg-[#134e4a] text-white text-xs font-semibold transition"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          Details ({(c.comments?.length || 0) + (c.attachments?.length || 0)})
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>

      {/* TICKET DETAIL, PHOTOS, TIMELINE & FEEDBACK MODAL */}
      {activeTicket && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-[#134e4a] text-white px-5 py-4 flex items-center justify-between rounded-t-2xl">
              <div className="min-w-0">
                <h3 className="text-lg font-bold truncate">{activeTicket.subject}</h3>
                <div className="text-xs text-teal-100 mt-0.5">
                  {activeTicket.category || "Other"} • Priority: {activeTicket.priority || "Medium"} • Status: {activeTicket.status}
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
                  Description
                </div>
                {activeTicket.description}
                {activeTicket.assignedTo?.name && (
                  <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700 text-xs">
                    <strong>Assigned Staff / Vendor:</strong> {activeTicket.assignedTo.name}
                    {activeTicket.assignedTo.contact ? ` (${activeTicket.assignedTo.contact})` : ""}
                  </div>
                )}
              </div>

              {/* Photos */}
              {activeTicket.attachments?.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
                    Attached Photos ({activeTicket.attachments.length})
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

              {/* Timeline Comments */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
                  Activity &amp; Comments ({activeTicket.comments?.length || 0})
                </h4>
                <div className="space-y-2.5 max-h-52 overflow-y-auto mb-3">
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
                            {cm.authorName || cm.authorRole}{" "}
                            <span className="text-[11px] font-normal text-[#0f766e] dark:text-teal-300 uppercase">
                              ({cm.authorRole})
                            </span>
                          </span>
                          <span className="text-slate-400">{formatDateTime(cm.createdAt)}</span>
                        </div>
                        <p className="text-slate-700 dark:text-slate-200">{cm.text}</p>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={handleAddComment} className="space-y-2.5">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Add a comment or follow-up..."
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-sm outline-none focus:ring-2 focus:ring-[#0f766e]"
                    />
                    <button
                      type="submit"
                      disabled={commenting}
                      className="px-4 py-2 bg-[#0f766e] hover:bg-[#134e4a] text-white rounded-xl text-xs sm:text-sm font-semibold transition disabled:opacity-50"
                    >
                      {commenting ? "Sending..." : "Send"}
                    </button>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                    <Paperclip className="w-3.5 h-3.5" />
                    <span>
                      {commentImages.length > 0
                        ? `${commentImages.length} photo(s) attached`
                        : "Attach photo"}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      className="hidden"
                      onChange={(e) => setCommentImages(Array.from(e.target.files || []).slice(0, 4))}
                    />
                  </label>
                </form>
              </div>

              {/* Post-Resolution Feedback */}
              {activeTicket.status === "Resolved" && (
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
                    Resolution Feedback
                  </h4>
                  {activeTicket.feedback?.rating ? (
                    <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-sm">
                      <div className="flex items-center gap-1 text-amber-500 font-bold">
                        {Array.from({ length: activeTicket.feedback.rating }).map((_, idx) => (
                          <Star key={idx} className="w-4 h-4 fill-amber-400 text-amber-400" />
                        ))}
                        <span className="ml-2 text-slate-800 dark:text-slate-200">
                          {activeTicket.feedback.rating} / 5
                        </span>
                      </div>
                      {activeTicket.feedback.comment && (
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                          {activeTicket.feedback.comment}
                        </p>
                      )}
                    </div>
                  ) : (
                    <form onSubmit={handleFeedbackSubmit} className="space-y-3">
                      <div className="flex items-center gap-2">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setFeedbackRating(star)}
                            className="p-1"
                          >
                            <Star
                              className={`w-6 h-6 ${
                                star <= feedbackRating
                                  ? "fill-amber-400 text-amber-400"
                                  : "text-slate-300 dark:text-slate-600"
                              }`}
                            />
                          </button>
                        ))}
                        <span className="text-xs font-semibold text-slate-500 ml-1">
                          {feedbackRating} Star{feedbackRating > 1 ? "s" : ""}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Optional feedback on repair quality..."
                          value={feedbackComment}
                          onChange={(e) => setFeedbackComment(e.target.value)}
                          className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-sm outline-none focus:ring-2 focus:ring-[#0f766e]"
                        />
                        <button
                          type="submit"
                          disabled={submittingFeedback}
                          className="px-4 py-2 bg-[#0f766e] hover:bg-[#134e4a] text-white rounded-xl text-xs sm:text-sm font-semibold"
                        >
                          {submittingFeedback ? "Saving..." : "Rate"}
                        </button>
                      </div>
                    </form>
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
