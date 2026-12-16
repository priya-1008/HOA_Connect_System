import React, { useEffect, useState } from "react";
import { API_BASE_URL } from "../../api/axios";
import axios from "axios";
import HeaderNavbar from "./HeaderNavbar";
import { PencilSquareIcon, TrashIcon } from "@heroicons/react/24/outline";

const ManageAmenities = ({ darkMode }) => {
  const [amenities, setAmenities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState(null);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
  });

  const getAuthConfig = () => ({
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
  });

  // Fetch amenities
  const fetchAmenities = async () => {
    try {
      setLoading(true);
      const config = getAuthConfig();
      const res = await axios.get(
        `${API_BASE_URL}/amenities/getamenities`,
        config
      );
      setAmenities(res.data.amenities || []);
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
    fetchAmenities();
  }, []);

  // On change
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Create amenity
  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const config = getAuthConfig();
      await axios.post(
        `${API_BASE_URL}/amenities/addamenity`,
        {
          name: formData.name,
          description: formData.description,
        },
        config
      );
      fetchAmenities();
      setFormData({ name: "", description: "" });
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to add amenity");
    }
  };

  // Edit
  const startEdit = (amenity) => {
    setIsEditing(true);
    setEditId(amenity._id);
    setFormData({
      name: amenity.name || "",
      description: amenity.description || "",
    });
  };

  // Update
  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      const config = getAuthConfig();
      await axios.put(
        `${API_BASE_URL}/amenities/updateamenity/${editId}`,
        {
          name: formData.name,
          description: formData.description,
        },
        config
      );
      fetchAmenities();
      setIsEditing(false);
      setEditId(null);
      setFormData({ name: "", description: "" });
    } catch (err) {
      console.error(err);
      setError("Failed to update amenity");
    }
  };

  // Delete
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this amenity?")) return;
    try {
      const config = getAuthConfig();
      await axios.delete(
        `${API_BASE_URL}/amenities/deleteamenity/${id}`,
        config
      );
      fetchAmenities();
    } catch (err) {
      console.error(err);
      setError("Failed to delete amenity");
    }
  };

  return (
    <main className="max-w-7xl mx-auto">
      <section className="rounded-2xl shadow-sm p-5 sm:p-8 bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 transition-colors duration-200">
        <h1 className="text-2xl sm:text-3xl font-extrabold mb-6 text-slate-900 dark:text-white tracking-tight">
          Manage Amenities
        </h1>

        {error && (
          <div className="mb-4 px-4 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 text-sm font-semibold text-center">
            {error}
          </div>
        )}

        {/* Amenity Form */}
        <form
          onSubmit={isEditing ? handleUpdate : handleCreate}
          className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8"
        >
          {/* Amenity Name */}
          <input
            type="text"
            name="name"
            placeholder="Amenity Name"
            value={formData.name}
            onChange={handleChange}
            className="p-3 border border-slate-300 dark:border-slate-700 rounded-xl text-sm sm:text-base bg-white dark:bg-[#17233b] text-slate-900 dark:text-white focus:ring-2 focus:ring-[#0f766e] outline-none"
          />

          {/* Amenity Description */}
          <textarea
            name="description"
            placeholder="Amenity Description"
            value={formData.description}
            onChange={handleChange}
            rows={1}
            className="p-3 border border-slate-300 dark:border-slate-700 rounded-xl text-sm sm:text-base bg-white dark:bg-[#17233b] text-slate-900 dark:text-white focus:ring-2 focus:ring-[#0f766e] outline-none"
          />

          {/* Buttons */}
          <div className="md:col-span-2 flex flex-wrap gap-3 pt-1 justify-end">
            <button
              type="submit"
              className="w-full sm:w-auto px-6 py-2.5 bg-[#0f766e] hover:bg-[#134e4a] text-white rounded-xl shadow-sm font-semibold text-sm sm:text-base transition"
            >
              {isEditing ? "Update Amenity" : "Add Amenity"}
            </button>

            {isEditing && (
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setEditId(null);
                  setFormData({ name: "", description: "" });
                }}
                className="w-full sm:w-auto px-6 py-2.5 bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-xl hover:bg-slate-300 dark:hover:bg-slate-600 font-semibold text-sm sm:text-base transition"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* Amenities Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="min-w-[540px] w-full text-sm text-left">
            <thead>
              <tr className="bg-[#134e4a] dark:bg-[#0d1526] text-white">
                <th className="px-4 py-3.5 font-semibold">Name</th>
                <th className="px-4 py-3.5 font-semibold">Description</th>
                <th className="px-4 py-3.5 font-semibold text-center">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {amenities.length === 0 ? (
                <tr>
                  <td colSpan="3" className="text-center py-8 text-slate-500 dark:text-slate-400 italic">
                    No amenities found.
                  </td>
                </tr>
              ) : (
                amenities.map((amenity, idx) => (
                  <tr
                    key={amenity._id}
                    className={`transition-colors ${
                      idx % 2 === 0
                        ? "bg-white dark:bg-[#111a2e]"
                        : "bg-slate-50/70 dark:bg-[#17233b]/60"
                    } hover:bg-teal-50/60 dark:hover:bg-slate-800/70`}
                  >
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">{amenity.name}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {amenity.description || "—"}
                    </td>

                    <td className="px-4 py-3 flex justify-center gap-2">
                      <button
                        onClick={() => startEdit(amenity)}
                        className="p-2 bg-[#0f766e] text-white rounded-lg hover:bg-[#134e4a] transition"
                        title="Edit Amenity"
                      >
                        <PencilSquareIcon className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => handleDelete(amenity._id)}
                        className="p-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
                        title="Delete Amenity"
                      >
                        <TrashIcon className="w-4 h-4" />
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
  );
};

const AmenitiesDashboard = () => {
  const [darkMode, setDarkMode] = useState(
    localStorage.getItem("darkMode") === "true"
  );

  useEffect(() => {
    localStorage.setItem("darkMode", darkMode);
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  return (
    <HeaderNavbar darkMode={darkMode} setDarkMode={setDarkMode}>
      <ManageAmenities darkMode={darkMode} />
    </HeaderNavbar>
  );
};

export default AmenitiesDashboard;
