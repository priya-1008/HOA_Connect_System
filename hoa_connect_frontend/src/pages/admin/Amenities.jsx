import React, { useEffect, useState } from "react";
import { API_BASE_URL } from "../../api/axios";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import HOAHeaderNavbar from "./HOAHeaderNavbar";

const Amenities = () => {
  const navigate = useNavigate();
  const [amenities, setAmenities] = useState([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const token = localStorage.getItem("token");

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }

    const fetchAmenities = async () => {
      setLoading(true);
      setError("");

      try {
        const res = await axios.get(
          `${API_BASE_URL}/hoaadmin/getamenities`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        // âœ… FIX: Handle ANY response format safely
        const list =
          Array.isArray(res.data)
            ? res.data
            : Array.isArray(res.data?.amenities)
            ? res.data.amenities
            : [];

        setAmenities(list);
      } catch (err) {
        console.error("Error fetching amenities:", err.response || err);
        setError(
          err?.response?.data?.message ||
            "Could not load amenities for this community."
        );
        setAmenities([]);
      } finally {
        setLoading(false);
      }
    };

    fetchAmenities();
  }, [navigate, token, success]);

  // -----------------------------
  // UPDATE MAINTENANCE STATUS
  // -----------------------------
  const handleChange = async (id, value) => {
    try {
      await axios.put(
        `${API_BASE_URL}/hoaadmin/updateamenity/${id}`,
        { maintenanceStatus: value },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // update UI instantly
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

  // -----------------------------
  // DELETE AMENITY
  // -----------------------------
  const handleDelete = async (id) => {
    if (!token) {
      navigate("/login");
      return;
    }

    setError("");
    setSuccess("");
    setDeletingId(id);

    try {
      await axios.delete(
        `${API_BASE_URL}/hoaadmin/deleteamenity/${id}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      setAmenities((prev) => prev.filter((a) => a._id !== id));
      setSuccess("Amenity deleted successfully.");
    } catch (err) {
      console.error("Error deleting amenity:", err.response || err);
      setError(err?.response?.data?.message || "Failed to delete amenity.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <HOAHeaderNavbar>
      <div className="min-h-full bg-[#f4f7f9] dark:bg-[#0b1220] p-4 sm:p-6 lg:p-8">
        <main className="max-w-7xl mx-auto">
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
                  <tr className="bg-[#134e4a] dark:bg-[#0d1526] text-white">
                    <th className="p-3.5 font-semibold text-left">Name</th>
                    <th className="p-3.5 font-semibold text-left">
                      Description
                    </th>
                    <th className="p-3.5 font-semibold text-left">
                      Maintenance Status
                    </th>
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
                            onChange={(e) =>
                              handleChange(a._id, e.target.value)
                            }
                            className="p-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-slate-100 rounded-xl w-full text-sm focus:ring-2 focus:ring-[#0f766e] outline-none"
                          >
                            <option value="">Select Maintenance Status</option>
                            <option value="available">Available</option>
                            <option value="under_maintenance">
                              Under Maintenance
                            </option>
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
        </main>
      </div>
    </HOAHeaderNavbar>
  );
};

export default Amenities;
