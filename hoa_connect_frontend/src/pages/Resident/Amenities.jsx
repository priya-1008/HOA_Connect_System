import React, { useEffect, useState } from "react";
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
  const [myBookings, setMyBookings] = useState([]);
  const [selectedAmenity, setSelectedAmenity] = useState(null);
  const [bookingDate, setBookingDate] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [purpose, setPurpose] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);

  const loadBookings = () => {
    const token = localStorage.getItem("token");
    if (!token) return;

    axios
      .get(`${API_BASE_URL}/resident/getmybookamenity`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        setMyBookings(res.data.booking || []);
      })
      .catch(() => console.log("Failed to load my bookings"));
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return navigate("/login");

    setLoading(true);

    axios
      .get(`${API_BASE_URL}/resident/getamenitiesbyresident`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        setAmenities(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => setError("Failed to load amenities"))
      .finally(() => setLoading(false));

    loadBookings();
  }, [navigate]);

  const handleBookAmenity = async () => {
    if (!selectedAmenity) return;

    if (!bookingDate) {
      setError("Please select a booking date.");
      return;
    }

    if (startTime >= endTime) {
      setError("End time must be after start time.");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) return navigate("/login");

    try {
      setBookingLoading(true);
      setError("");

      const res = await axios.post(
        `${API_BASE_URL}/resident/bookamenity`,
        {
          amenityId: selectedAmenity._id,
          bookingDate,
          startTime,
          endTime,
          purpose,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setSuccess(res.data.message || "Amenity booking submitted");
      setSelectedAmenity(null);
      setBookingDate("");
      setStartTime("09:00");
      setEndTime("10:00");
      setPurpose("");
      loadBookings();
    } catch (err) {
      setError(err.response?.data?.message || "Booking failed");
    } finally {
      setBookingLoading(false);
    }
  };

  const handleCancelBooking = async (bookingId) => {
    const token = localStorage.getItem("token");
    if (!token) return navigate("/login");

    try {
      setError("");
      const res = await axios.put(
        `${API_BASE_URL}/resident/cancelbooking/${bookingId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSuccess(res.data.message || "Booking cancelled");
      loadBookings();
    } catch (err) {
      setError(err.response?.data?.message || "Could not cancel booking");
    }
  };

  return (
    <HOAHeaderNavbar>
      <div className="min-h-full bg-[#f4f7f9] dark:bg-[#0b1220] p-4 sm:p-6 lg:p-8">
        <main className="max-w-7xl mx-auto space-y-6">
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

            {loading && (
              <p className="text-center text-slate-500 dark:text-slate-400 text-sm mb-4">
                Loading amenities...
              </p>
            )}

            <div className="w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="min-w-[600px] w-full text-sm">
                <thead>
                  <tr className="bg-[#134e4a] text-white">
                    <th className="p-3.5 font-semibold text-left">Name</th>
                    <th className="p-3.5 font-semibold text-left">Description</th>
                    <th className="p-3.5 font-semibold text-left">Maintenance</th>
                    <th className="p-3.5 font-semibold text-center">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {!loading && amenities.length === 0 && (
                    <tr>
                      <td
                        colSpan={4}
                        className="text-center py-8 italic font-medium text-slate-500 dark:text-slate-400"
                      >
                        No amenities found.
                      </td>
                    </tr>
                  )}

                  {amenities.map((a, index) => (
                    <tr
                      key={a._id}
                      className={`transition-colors ${
                        index % 2 === 0
                          ? "bg-white dark:bg-[#111a2e]"
                          : "bg-slate-50/70 dark:bg-[#17233b]/60"
                      } hover:bg-teal-50/60 dark:hover:bg-slate-800/70`}
                    >
                      <td className="px-4 py-3 text-slate-900 dark:text-slate-100 font-semibold">{a.name}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{a.description}</td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-200 capitalize">
                        {a.maintenanceStatus || "available"}
                      </td>

                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => {
                            setSelectedAmenity(a);
                            setError("");
                            setSuccess("");
                          }}
                          disabled={a.maintenanceStatus !== "available"}
                          className={`px-4 py-1.5 rounded-lg text-white font-semibold text-xs sm:text-sm transition ${
                            a.maintenanceStatus === "available"
                              ? "bg-[#0f766e] hover:bg-[#134e4a]"
                              : "bg-slate-400 cursor-not-allowed"
                          }`}
                        >
                          {a.maintenanceStatus === "available"
                            ? "Book Slot"
                            : "Unavailable"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="w-full bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-5 sm:p-8">
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mb-5">
              My Booked Amenities
            </h3>

            <div className="w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="min-w-[740px] w-full text-sm">
                <thead>
                  <tr className="bg-[#134e4a] text-white">
                    <th className="p-3.5 text-left font-semibold">Amenity</th>
                    <th className="p-3.5 text-left font-semibold">Booking Date</th>
                    <th className="p-3.5 text-left font-semibold">Time Slot</th>
                    <th className="p-3.5 text-left font-semibold">Purpose</th>
                    <th className="p-3.5 text-left font-semibold">Status</th>
                    <th className="p-3.5 text-left font-semibold">Remarks</th>
                    <th className="p-3.5 text-center font-semibold">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {myBookings.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="text-center py-8 italic text-slate-500 dark:text-slate-400 font-medium"
                      >
                        No booked amenities found.
                      </td>
                    </tr>
                  )}

                  {myBookings.map((b, i) => (
                    <tr
                      key={b._id}
                      className={`transition-colors ${
                        i % 2 === 0
                          ? "bg-white dark:bg-[#111a2e]"
                          : "bg-slate-50/70 dark:bg-[#17233b]/60"
                      }`}
                    >
                      <td className="px-4 py-3 text-slate-900 dark:text-slate-100 font-semibold">
                        {b.amenity?.name}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {b.bookingDate?.substring(0, 10)}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {b.startTime || "09:00"} – {b.endTime || "10:00"}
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
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400 text-xs">
                        {b.adminRemarks || "—"}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {["Pending", "Approved"].includes(b.status || "Pending") ? (
                          <button
                            onClick={() => handleCancelBooking(b._id)}
                            className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold transition"
                          >
                            Cancel
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {selectedAmenity && (
            <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex justify-center items-center z-50 p-4">
              <div className="bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 w-full max-w-md shadow-2xl space-y-4">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white text-center">
                  Book Amenity Slot
                </h3>

                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Amenity:{" "}
                  <span className="font-bold text-slate-900 dark:text-white">{selectedAmenity.name}</span>
                </p>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                    Booking Date
                  </label>
                  <input
                    type="date"
                    min={new Date().toISOString().split("T")[0]}
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-[#0f766e]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                      Start Time
                    </label>
                    <input
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-[#0f766e]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                      End Time
                    </label>
                    <input
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-[#0f766e]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                    Purpose (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={200}
                    placeholder="e.g., Family gathering, tennis match"
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-[#0f766e]"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    className="px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-xl text-sm font-semibold"
                    onClick={() => {
                      setSelectedAmenity(null);
                      setBookingDate("");
                      setPurpose("");
                    }}
                  >
                    Cancel
                  </button>

                  <button
                    disabled={bookingLoading}
                    className="px-4 py-2 bg-[#0f766e] hover:bg-[#134e4a] text-white rounded-xl text-sm font-semibold disabled:opacity-60"
                    onClick={handleBookAmenity}
                  >
                    {bookingLoading ? "Booking..." : "Book Now"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </HOAHeaderNavbar>
  );
};

export default Amenities;
