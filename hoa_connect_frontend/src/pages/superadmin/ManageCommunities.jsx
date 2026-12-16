import React, { useEffect, useState } from "react";
import { API_BASE_URL } from "../../api/axios";
import axios from "axios";
import HeaderNavbar from "./HeaderNavbar";
import { PencilSquareIcon, TrashIcon } from "@heroicons/react/24/outline";

const ManageCommunities = ({ darkMode }) => {
  const [communities, setCommunities] = useState([]);
  const [amenities, setAmenities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState(null);

  // Form fields mapped to backend controller
  const [formData, setFormData] = useState({
    communityName: "",
    address: "",
    hoaAdminName: "",
    hoaAdminEmail: "",
    hoaAdminPassword: "",
    hoaAdminPhoneNumber: "",
    isResident: false,
    amenityIds: [], // MULTIPLE amenities
  });

  const getAuthConfig = () => ({
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
  });

  // ---------- Fetch Communities ----------
  const fetchCommunities = async () => {
    try {
      setLoading(true);
      const res = await axios.get(
        `${API_BASE_URL}/superadmin/getcommunities`,
        getAuthConfig()
      );
      setCommunities(res.data?.communities || []);
      setError("");
    } catch (err) {
      console.error(err);
      setError("Failed to load communities");
      setCommunities([]);
    } finally {
      setLoading(false);
    }
  };

  // ---------- Fetch Amenities ----------
  const fetchAmenities = async () => {
    try {
      setLoading(true);
      const res = await axios.get(
        `${API_BASE_URL}/amenities/getamenities`,
        getAuthConfig()
      );
      setAmenities(res.data?.amenities || []);
      setError("");
    } catch (err) {
      console.error(err);
      setError("Failed to load amenities");
      setAmenities([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCommunities();
    fetchAmenities();
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const toggleAmenity = (amenityId) => {
    setFormData((prev) => {
      const exists = prev.amenityIds.includes(amenityId);
      return {
        ...prev,
        amenityIds: exists
          ? prev.amenityIds.filter((id) => id !== amenityId)
          : [...prev.amenityIds, amenityId],
      };
    });
  };

  // ---------- Create Community ----------
  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        communityName: formData.communityName,
        address: formData.address,
        // send whole array of amenity ids
        amenities: formData.amenityIds,
        isResident: formData.isResident,
        hoaAdminName: formData.hoaAdminName,
        hoaAdminEmail: formData.hoaAdminEmail,
        hoaAdminPassword: formData.hoaAdminPassword,
        hoaAdminPhoneNumber: formData.hoaAdminPhoneNumber,
      };

      await axios.post(
        `${API_BASE_URL}/superadmin/addCommunity`,
        payload,
        getAuthConfig()
      );
      await fetchCommunities();
      setFormData({
        communityName: "",
        address: "",
        hoaAdminName: "",
        hoaAdminEmail: "",
        hoaAdminPassword: "",
        hoaAdminPhoneNumber: "",
        isResident: false,
        amenityIds: [],
      });
      setError("");
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to create community");
    }
  };

  // ---------- Start Edit ----------
  const startEdit = (comm) => {
    setIsEditing(true);
    setEditId(comm._id);

    // collect all amenity ids for this community
    const ids =
      Array.isArray(comm.amenities) && comm.amenities.length > 0
        ? comm.amenities.map((a) => a._id?.toString() || a.toString())
        : [];

    setFormData((prev) => ({
      ...prev,
      communityName: comm.name || "",
      address: comm.address || "",
      hoaAdminName: comm.user?.name || "",
      hoaAdminEmail: comm.user?.email || "",
      hoaAdminPassword: "",
      // keep existing phone number in state so it doesn't disappear visually
      hoaAdminPhoneNumber: comm.user?.phoneNo || "",
      isResident: comm.user?.isResident ?? false,
      amenityIds: ids,
    }));
  };

  // ---------- Update Community (only HOA admin replace) ----------
  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      // replaceHoaAdmin can only change name/email/password
      await axios.put(
        `${API_BASE_URL}/superadmin/updatecommunities/${editId}/replace-admin`,
        {
          newAdminName: formData.hoaAdminName,
          newAdminEmail: formData.hoaAdminEmail,
          newAdminPassword: formData.hoaAdminPassword,
          newAdminPhoneNo: formData.hoaAdminPhoneNumber,
          amenities: formData.amenityIds, // array of ids
        },
        getAuthConfig()
      );

      await fetchCommunities();
      setIsEditing(false);
      setEditId(null);
      setFormData({
        communityName: "",
        address: "",
        hoaAdminName: "",
        hoaAdminEmail: "",
        hoaAdminPassword: "",
        hoaAdminPhoneNumber: "",
        isResident: false,
        amenityIds: [],
      });
      setError("");
    } catch (err) {
      console.error(err);
      setError("Failed to update community");
    }
  };

  // ---------- Delete Community ----------
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this community?")) return;
    try {
      await axios.delete(
        `${API_BASE_URL}/superadmin/deleteCommunity/${id}`,
        getAuthConfig()
      );
      await fetchCommunities();
      setError("");
    } catch (err) {
      console.error(err);
      setError("Failed to delete community");
    }
  };

  return (
    <main className="max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Manage HOA Admin Communities
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Create communities, assign HOA Admins, and configure available amenities.
          </p>
        </div>
        <span className="self-start sm:self-auto inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 text-[#0f766e] dark:bg-teal-950/60 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
          {communities.length} {communities.length === 1 ? "Community" : "Communities"}
        </span>
      </div>

      {/* Form Card */}
      <section className="rounded-2xl shadow-sm p-5 sm:p-7 bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 transition-colors duration-200">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4 mb-6">
          <h3 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
            {isEditing ? "Update Community & HOA Admin" : "Add New Community"}
          </h3>
          {isEditing && (
            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
              Editing Mode
            </span>
          )}
        </div>

        {error && (
          <div className="mb-5 px-4 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 text-sm font-semibold text-center">
            {error}
          </div>
        )}

        <form
          onSubmit={isEditing ? handleUpdate : handleCreate}
          autoComplete="off"
          className="space-y-6"
        >
          {/* Community Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Community Name
              </label>
              <input
                type="text"
                name="communityName"
                placeholder="e.g., Suman Ekta"
                value={formData.communityName}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 border border-slate-300 dark:border-slate-700 rounded-xl text-sm bg-white dark:bg-[#17233b] text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-[#0f766e] focus:border-[#0f766e] outline-none transition"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Community Address
              </label>
              <input
                name="address"
                placeholder="e.g., Morabhagal, Surat"
                value={formData.address}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 border border-slate-300 dark:border-slate-700 rounded-xl text-sm bg-white dark:bg-[#17233b] text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-[#0f766e] focus:border-[#0f766e] outline-none transition"
                required
              />
            </div>
          </div>

          {/* HOA Admin Details */}
          <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                HOA Admin Name
              </label>
              <input
                type="text"
                name="hoaAdminName"
                placeholder="Enter admin full name"
                value={formData.hoaAdminName}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 border border-slate-300 dark:border-slate-700 rounded-xl text-sm bg-white dark:bg-[#17233b] text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-[#0f766e] focus:border-[#0f766e] outline-none transition"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                HOA Admin Email
              </label>
              <input
                type="email"
                name="hoaAdminEmail"
                autoComplete="off"
                placeholder="admin@community.com"
                value={formData.hoaAdminEmail}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 border border-slate-300 dark:border-slate-700 rounded-xl text-sm bg-white dark:bg-[#17233b] text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-[#0f766e] focus:border-[#0f766e] outline-none transition"
              />
            </div>

            {!isEditing && (
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  HOA Admin Password
                </label>
                <input
                  type="password"
                  name="hoaAdminPassword"
                  autoComplete="new-password"
                  placeholder="Create password"
                  value={formData.hoaAdminPassword}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 border border-slate-300 dark:border-slate-700 rounded-xl text-sm bg-white dark:bg-[#17233b] text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-[#0f766e] focus:border-[#0f766e] outline-none transition"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                HOA Admin Phone Number
              </label>
              <input
                type="text"
                name="hoaAdminPhoneNumber"
                placeholder="10-digit mobile number"
                maxLength="10"
                value={formData.hoaAdminPhoneNumber}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 border border-slate-300 dark:border-slate-700 rounded-xl text-sm bg-white dark:bg-[#17233b] text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-[#0f766e] focus:border-[#0f766e] outline-none transition"
              />
            </div>
          </div>

          {/* Amenities Chips + Resident Toggle */}
          <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <div className="space-y-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Select Amenities ({formData.amenityIds.length} selected)
              </label>
              <div className="p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#17233b] flex flex-wrap gap-2 min-h-[56px]">
                {amenities.length === 0 ? (
                  <span className="text-xs text-slate-400 italic">No amenities available</span>
                ) : (
                  amenities.map((a) => {
                    const selected = formData.amenityIds.includes(a._id);
                    return (
                      <button
                        key={a._id}
                        type="button"
                        onClick={() => toggleAmenity(a._id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                          selected
                            ? "bg-[#0f766e] text-white border-[#0f766e] shadow-xs"
                            : "bg-white dark:bg-[#111a2e] text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-600 hover:border-[#0f766e]"
                        }`}
                      >
                        {selected ? `✓ ${a.name}` : a.name}
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Role Option
              </label>
              <label className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#17233b] text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer hover:border-[#0f766e] transition">
                <input
                  type="checkbox"
                  name="isResident"
                  checked={formData.isResident}
                  onChange={handleChange}
                  className="w-4 h-4 accent-[#0f766e] rounded cursor-pointer"
                />
                <span>HOA Admin is also a resident</span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2 justify-end">
            {isEditing && (
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setEditId(null);
                  setFormData({
                    communityName: "",
                    address: "",
                    hoaAdminName: "",
                    hoaAdminEmail: "",
                    hoaAdminPassword: "",
                    hoaAdminPhoneNumber: "",
                    isResident: false,
                    amenityIds: [],
                  });
                }}
                className="w-full sm:w-auto px-5 py-2.5 bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-xl hover:bg-slate-300 dark:hover:bg-slate-600 font-semibold text-sm transition"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              className="w-full sm:w-auto px-6 py-2.5 bg-[#0f766e] hover:bg-[#134e4a] text-white rounded-xl shadow-sm font-semibold text-sm transition"
            >
              {isEditing ? "Update Community" : "Add Community"}
            </button>
          </div>
        </form>
      </section>

      {/* Table Card */}
      <section className="rounded-2xl shadow-sm bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-5 sm:px-7 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
            Registered Communities
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-[860px] w-full text-left text-sm">
            <thead>
              <tr className="bg-[#134e4a] text-white">
                <th className="px-4 py-3.5 font-semibold">Name</th>
                <th className="px-4 py-3.5 font-semibold">Address</th>
                <th className="px-4 py-3.5 font-semibold">Admin Name</th>
                <th className="px-4 py-3.5 font-semibold">Email</th>
                <th className="px-4 py-3.5 font-semibold">Phone No</th>
                <th className="px-4 py-3.5 font-semibold">Amenities</th>
                <th className="px-4 py-3.5 font-semibold text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {loading && communities.length === 0 ? (
                <tr>
                  <td
                    colSpan="7"
                    className="px-6 py-8 text-center text-slate-500 dark:text-slate-400 italic"
                  >
                    Loading communities...
                  </td>
                </tr>
              ) : communities.length === 0 ? (
                <tr>
                  <td
                    colSpan="7"
                    className="px-6 py-8 text-center text-slate-500 dark:text-slate-400 italic"
                  >
                    No communities found.
                  </td>
                </tr>
              ) : (
                communities.map((comm, idx) => (
                  <tr
                    key={comm._id}
                    className={`transition-colors ${
                      idx % 2 === 0
                        ? "bg-white dark:bg-[#111a2e]"
                        : "bg-slate-50/70 dark:bg-[#17233b]/50"
                    } hover:bg-teal-50/60 dark:hover:bg-slate-800/70`}
                  >
                    <td className="px-4 py-3.5 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {comm.name}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                      {comm.address}
                    </td>
                    <td className="px-4 py-3.5 text-slate-700 dark:text-slate-200 whitespace-nowrap">
                      {comm.user?.name || "-"}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                      {comm.user?.email || "-"}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {comm.user?.phoneNo || "-"}
                    </td>
                    <td className="px-4 py-3.5">
                      {Array.isArray(comm.amenities) && comm.amenities.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {comm.amenities.map((a) => (
                            <span
                              key={a._id || a.name}
                              className="px-2 py-0.5 rounded-md text-xs font-medium bg-teal-50 text-[#0f766e] dark:bg-teal-950/60 dark:text-teal-300 border border-teal-200/70 dark:border-teal-800/70"
                            >
                              {a.name}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex justify-center gap-2">
                        <button
                          onClick={() => startEdit(comm)}
                          className="p-2 bg-[#0f766e] text-white rounded-lg hover:bg-[#134e4a] flex items-center gap-1 transition"
                          title="Edit Community"
                        >
                          <PencilSquareIcon className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(comm._id)}
                          className="p-2 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center gap-1 transition"
                          title="Delete Community"
                        >
                          <TrashIcon className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
};

const Dashboard = () => {
  const [darkMode, setDarkMode] = useState(
    localStorage.getItem("darkMode") === "true"
  );

  useEffect(() => {
    localStorage.setItem("darkMode", darkMode);
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  return (
    <HeaderNavbar darkMode={darkMode} setDarkMode={setDarkMode}>
      <ManageCommunities darkMode={darkMode} />
    </HeaderNavbar>
  );
};

export default Dashboard;
