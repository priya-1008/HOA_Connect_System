import React, { useEffect, useState, useCallback } from "react";
import { API_BASE_URL } from "../../api/axios";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import HOAHeaderNavbar from "./HOAHeaderNavbar";

const STATUS_BADGE = {
  Pending: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  Approved: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  Rejected: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300",
  Cancelled: "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
};

const Amenities = () => {
  const navigate = useNavigate();
  const [amenities, setAmenities] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [bookingFilter, setBookingFilter] = useState("All");
  const [remarksByBooking, setRemarksByBooking] = useState({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [updatingBookingId, setUpdatingBookingId] = useState(null);

  const token = localStorage.getItem("token");

  const fetchData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");

    try {
      const [amenitiesResult, bookingsResult] = await Promise.allSettled([
        axios.get(`${API_BASE_URL}/hoaadmin/getamenities`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        axios.get(`${API_BASE_URL}/hoaadmin/amenity-bookings`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (amenitiesResult.status === "fulfilled") {
        const res = amenitiesResult.value;
        const list = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.data?.amenities)
          ? res.data.amenities
          : [];
        setAmenities(list);
      } else {
        setError(
          amenitiesResult.reason?.response?.data?.message ||
            "Could not load amenities for this community."
        );
      }

      if (bookingsResult.status === "fulfilled") {
        setBookings(bookingsResult.value.data?.bookings || []);
      } else {
        console.warn("Could not load amenity bookings:", bookingsResult.reason);
      }
    } catch (err) {
      console.error("Error fetching amenities:", err.response || err);
      setError(
        err?.response?.data?.message ||
          "Could not load amenities for this community."
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    fetchData();
  }, [navigate, token, fetchData]);

  const handleChange = async (id, value) => {
    try {
      setError("");
      await axios.put(
        `${API_BASE_URL}/hoaadmin/updateamenity/${id}`,
        { maintenanceStatus: value },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setAmenities((prev) =>
        prev.map((item) =>
          item._id === id ? { ...item, maintenanceStatus: value } : item
        )
      );

      setSuccess("Maintenance status updated!");
    } catch (err) {
      console.error("Error updating amenity:", err);
      setError("Failed to update status");
    }
  };

  const handleBookingAction = async (bookingId, status) => {
    try {
      setError("");
      setSuccess("");
      setUpdatingBookingId(bookingId);
      const adminRemarks = remarksByBooking[bookingId] || "";

      const res = await axios.put(
        `${API_BASE_URL}/hoaadmin/amenity-bookings/${bookingId}`,
        { status, adminRemarks },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setBookings((prev) =>
        prev.map((b) =>
          b._id === bookingId
            ? { ...b, status, adminRemarks }
            : b
        )
      );
      setSuccess(res.data?.message || `Booking ${status.toLowerCase()}`);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to update booking");
    } finally {
      setUpdatingBookingId(null);
    }
  };

  const filteredBookings =
    bookingFilter === "All"
      ? bookings
      : bookings.filter((b) => (b.status || "Pending") === bookingFilter);

  const pendingCount = bookings.filter((b) => (b.status || "Pending") === "Pending").length;

  return (
    <HOAHeaderNavbar>
      <div className="min-h-full bg-[#f4f7f9] dark:bg-[#0b1220] p-4 sm:p-6 lg:p-8">
        <main className="max-w-7xl mx-auto space-y-6">
          {/* Amenity Maintenance Card */}
          <section className="w-full bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-5 sm:p-8">
            <h2 className="text-2xl sm:text-3xl font-extrabold mb-6 text-slate-900 dark:text-white tracking-tight">
              Amenities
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

            <div className="w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="min-w-[600px] w-full text-sm">
                <thead>
                  <tr className="bg-[#134e4a] text-white">
                    <th className="p-3.5 font-semibold text-left">Name</th>
                    <th className="p-3.5 font-semibold text-left">Description</th>
                    <th className="p-3.5 font-semibold text-left">Maintenance Status</th>
                  </tr>
                </thead>

                <tbody className="align-top divide-y divide-slate-200 dark:divide-slate-800">
                  {loading ? (
                    <tr>
                      <td
                        colSpan={3}
                        className="text-center font-medium py-8 text-slate-500 dark:text-slate-400 italic"
                      >
                        Loading...
                      </td>
                    </tr>
                  ) : amenities.length === 0 ? (
                    <tr>
                      <td
                        colSpan={3}
                        className="text-center font-medium py-8 text-slate-500 dark:text-slate-400 italic"
                      >
                        No amenities found.
                      </td>
                    </tr>
                  ) : (
                    amenities.map((a, index) => (
                      <tr
                        key={a._id}
                        className={`transition-colors ${
                          index % 2 === 0
                            ? "bg-white dark:bg-[#111a2e]"
                            : "bg-slate-50/70 dark:bg-[#17233b]/60"
                        } hover:bg-teal-50/60 dark:hover:bg-slate-800/70`}
                      >
                        <td className="px-4 py-3 text-slate-900 dark:text-slate-100 font-semibold break-words">
                          {a.name}
                        </td>

                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300 break-words whitespace-pre-wrap">
                          {a.description}
                        </td>

                        <td className="px-4 py-3">
                          <select
                            value={a.maintenanceStatus}
                            onChange={(e) => handleChange(a._id, e.target.value)}
                            className="p-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-slate-100 rounded-xl w-full text-sm focus:ring-2 focus:ring-[#0f766e] outline-none"
                          >
                            <option value="">Select Maintenance Status</option>
                            <option value="available">Available</option>
                            <option value="under_maintenance">Under Maintenance</option>
                            <option value="closed">Closed</option>
                          </select>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Amenity Booking Approvals Card */}
          <section className="w-full bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-5 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
              <div className="flex items-center gap-3">
                <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                  Amenity Booking Requests
                </h3>
                {pendingCount > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                    {pendingCount} Pending
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {["All", "Pending", "Approved", "Rejected"].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setBookingFilter(tab)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      bookingFilter === tab
                        ? "bg-[#0f766e] text-white"
                        : "bg-slate-100 dark:bg-[#17233b] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            <div className="w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="min-w-[820px] w-full text-sm">
                <thead>
                  <tr className="bg-[#134e4a] text-white">
                    <th className="p-3.5 text-left font-semibold">Amenity</th>
                    <th className="p-3.5 text-left font-semibold">Resident</th>
                    <th className="p-3.5 text-left font-semibold">Date &amp; Slot</th>
                    <th className="p-3.5 text-left font-semibold">Purpose</th>
                    <th className="p-3.5 text-left font-semibold">Status</th>
                    <th className="p-3.5 text-left font-semibold">Remarks</th>
                    <th className="p-3.5 text-center font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredBookings.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500 dark:text-slate-400 italic">
                        No booking requests found.
                      </td>
                    </tr>
                  ) : (
                    filteredBookings.map((b, idx) => (
                      <tr
                        key={b._id}
                        className={`transition-colors ${
                          idx % 2 === 0
                            ? "bg-white dark:bg-[#111a2e]"
                            : "bg-slate-50/70 dark:bg-[#17233b]/60"
                        }`}
                      >
                        <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">
                          {b.amenity?.name || "—"}
                        </td>
                        <td className="px-4 py-3 text-slate-700 dark:text-slate-200">
                          <div className="font-medium">{b.user?.name || "—"}</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {b.user?.houseNumber ? `House ${b.user.houseNumber}` : b.user?.email}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          <div>{b.bookingDate ? b.bookingDate.substring(0, 10) : "—"}</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {b.startTime || "09:00"} – {b.endTime || "10:00"}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          {b.purpose || "—"}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              STATUS_BADGE[b.status] || STATUS_BADGE.Pending
                            }`}
                          >
                            {b.status || "Pending"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {(b.status || "Pending") === "Pending" ? (
                            <input
                              type="text"
                              placeholder="Optional remark"
                              value={remarksByBooking[b._id] || ""}
                              onChange={(e) =>
                                setRemarksByBooking((prev) => ({
                                  ...prev,
                                  [b._id]: e.target.value,
                                }))
                              }
                              className="w-36 px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white outline-none focus:ring-1 focus:ring-[#0f766e]"
                            />
                          ) : (
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              {b.adminRemarks || "—"}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {(b.status || "Pending") === "Pending" ? (
                            <div className="flex justify-center gap-2">
                              <button
                                disabled={updatingBookingId === b._id}
                                onClick={() => handleBookingAction(b._id, "Approved")}
                                className="px-3 py-1.5 bg-[#0f766e] hover:bg-[#134e4a] text-white rounded-lg text-xs font-semibold transition disabled:opacity-50"
                              >
                                Approve
                              </button>
                              <button
                                disabled={updatingBookingId === b._id}
                                onClick={() => handleBookingAction(b._id, "Rejected")}
                                className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold transition disabled:opacity-50"
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">Reviewed</span>
                          )}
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

export default Amenities;
