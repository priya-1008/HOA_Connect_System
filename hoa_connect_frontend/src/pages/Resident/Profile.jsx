import React, { useEffect, useState, useMemo } from "react";
import { API_BASE_URL } from "../../api/axios";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
  User,
  Mail,
  Phone,
  Home,
  Calendar,
  BadgeCheck,
  ShieldCheck,
  Users,
  Car,
  Plus,
  Trash2,
} from "lucide-react";
import HOAHeaderNavbar from "./HOAHeaderNavbar";

const Profile = () => {
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phoneNo: "",
    houseNumber: "",
    residentType: "owner",
  });
  const [familyMembers, setFamilyMembers] = useState([]);
  const [vehicles, setVehicles] = useState([]);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const avatarUrl = useMemo(() => {
    if (!form.name) return "https://api.dicebear.com/7.x/lorelei/svg?seed=Lucky";
    return `https://api.dicebear.com/7.x/lorelei/svg?seed=${encodeURIComponent(form.name)}&backgroundColor=b6e3f4,c0aede,d1d4f9`;
  }, [form.name]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return navigate("/login");

    const fetchProfile = async () => {
      try {
        setLoading(true);
        const res = await axios.get(`${API_BASE_URL}/resident/getmyprofile`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        const data = res.data.profile;
        setProfile(data);
        setForm({
          name: data.name || "",
          email: data.email || "",
          phoneNo: data.phoneNo || "",
          houseNumber: data.houseNumber || "",
          residentType: data.residentType || "owner",
        });
        setFamilyMembers(Array.isArray(data.familyMembers) ? data.familyMembers : []);
        setVehicles(Array.isArray(data.vehicles) ? data.vehicles : []);
      } catch (err) {
        console.error(err);
        setError("Unable to fetch profile details.");
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [navigate]);

  const handleUpdate = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("token");

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        name: form.name,
        email: form.email,
        phoneNo: form.phoneNo,
        houseNumber: form.houseNumber,
        residentType: form.residentType,
        familyMembers,
        vehicles,
      };

      const res = await axios.put(
        `${API_BASE_URL}/resident/updateprofile`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data) {
        setSuccess("Profile & household details updated successfully!");
      }
    } catch (err) {
      console.error("Update Error:", err.response?.data);
      setError(err.response?.data?.message || "Server error: Profile not updated in database.");
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const addFamilyMember = () => {
    setFamilyMembers((prev) => [...prev, { name: "", relation: "", age: "" }]);
  };

  const updateFamilyMember = (idx, field, val) => {
    setFamilyMembers((prev) =>
      prev.map((m, i) => (i === idx ? { ...m, [field]: val } : m))
    );
  };

  const removeFamilyMember = (idx) => {
    setFamilyMembers((prev) => prev.filter((_, i) => i !== idx));
  };

  const addVehicle = () => {
    setVehicles((prev) => [...prev, { number: "", type: "Car" }]);
  };

  const updateVehicle = (idx, field, val) => {
    setVehicles((prev) =>
      prev.map((v, i) => (i === idx ? { ...v, [field]: val } : v))
    );
  };

  const removeVehicle = (idx) => {
    setVehicles((prev) => prev.filter((_, i) => i !== idx));
  };

  return (
    <HOAHeaderNavbar>
      <div className="min-h-full bg-[#f4f7f9] dark:bg-[#0b1220] p-4 sm:p-6 lg:p-8">
        <main className="max-w-5xl mx-auto">
          <section className="w-full space-y-6">
            {/* TOP PROFILE HEADER */}
            <div className="bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-6 sm:p-8 flex flex-col md:flex-row items-center gap-6 sm:gap-8">
              <div className="relative shrink-0">
                <img src={avatarUrl} alt="Avatar" className="w-24 h-24 sm:w-32 sm:h-32 rounded-full border-4 border-[#0f766e] bg-slate-100 shadow-md" />
                <div className="absolute bottom-0 right-0 bg-[#0f766e] p-1.5 rounded-full border-2 border-white dark:border-[#111a2e]">
                  <BadgeCheck size={18} className="text-white" />
                </div>
              </div>

              <div className="text-center md:text-left flex-1 min-w-0">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white uppercase truncate">
                  {form.name || "Resident"}
                </h2>
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mt-3">
                  <span className="bg-[#134e4a] text-white px-4 py-1.5 rounded-xl text-xs font-bold tracking-wider uppercase">
                    {profile?.role || "Resident"} • {form.residentType}
                  </span>
                  <p className="text-slate-600 dark:text-slate-300 font-semibold text-sm flex items-center gap-1.5">
                    <Calendar size={16} className="text-[#0f766e] dark:text-teal-300" />
                    Joined: {profile ? new Date(profile.createdAt).toLocaleDateString() : "--/--/----"}
                  </p>
                </div>
              </div>
            </div>

            {/* MAIN ACCOUNT & HOUSEHOLD SETTINGS */}
            <div className="bg-white dark:bg-[#111a2e] rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="bg-[#134e4a] px-6 py-4">
                <h3 className="text-lg sm:text-xl font-bold text-white tracking-wide flex items-center gap-2.5">
                  <ShieldCheck size={22} /> Account &amp; Household Settings
                </h3>
              </div>

              <div className="p-5 sm:p-8">
                {loading && <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Loading profile...</p>}
                {error && <div className="mb-5 bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 p-3.5 rounded-xl text-center font-semibold text-sm border border-red-200 dark:border-red-800">{error}</div>}
                {success && <div className="mb-5 bg-teal-50 dark:bg-teal-950/50 text-[#0f766e] dark:text-teal-300 p-3.5 rounded-xl text-center font-semibold text-sm border border-teal-200 dark:border-teal-800">{success}</div>}

                <form onSubmit={handleUpdate} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {[
                      { label: "Full Name", name: "name", icon: <User size={16}/>, value: form.name },
                      { label: "Email Address", name: "email", icon: <Mail size={16}/>, value: form.email },
                      { label: "Phone Number", name: "phoneNo", icon: <Phone size={16}/>, value: form.phoneNo },
                      { label: "House / Unit No", name: "houseNumber", icon: <Home size={16}/>, value: form.houseNumber },
                    ].map((field) => (
                      <div key={field.name} className="flex flex-col gap-1.5">
                        <label className="text-slate-700 dark:text-slate-300 font-semibold text-xs uppercase flex items-center gap-2 tracking-wider">
                          {field.icon} {field.label}
                        </label>
                        <input
                          type="text"
                          name={field.name}
                          value={field.value}
                          onChange={handleChange}
                          className="w-full bg-white dark:bg-[#17233b] border border-slate-300 dark:border-slate-700 px-4 py-2.5 rounded-xl text-slate-900 dark:text-white font-medium text-sm sm:text-base focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/20 outline-none transition"
                        />
                      </div>
                    ))}

                    <div className="flex flex-col gap-1.5">
                      <label className="text-slate-700 dark:text-slate-300 font-semibold text-xs uppercase flex items-center gap-2 tracking-wider">
                        <Home size={16} /> Residency Type
                      </label>
                      <select
                        name="residentType"
                        value={form.residentType}
                        onChange={handleChange}
                        className="w-full bg-white dark:bg-[#17233b] border border-slate-300 dark:border-slate-700 px-4 py-2.5 rounded-xl text-slate-900 dark:text-white font-medium text-sm sm:text-base focus:border-[#0f766e] outline-none transition"
                      >
                        <option value="owner">Owner</option>
                        <option value="tenant">Tenant</option>
                      </select>
                    </div>
                  </div>

                  {/* Family Members */}
                  <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
                        <Users size={16} /> Family Members ({familyMembers.length})
                      </h4>
                      <button
                        type="button"
                        onClick={addFamilyMember}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-[#0f766e] dark:text-teal-300 border border-teal-200 dark:border-teal-800 text-xs font-semibold hover:bg-teal-100 transition"
                      >
                        <Plus size={14} /> Add Member
                      </button>
                    </div>

                    {familyMembers.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400 italic">No family members added yet.</p>
                    ) : (
                      <div className="space-y-2.5">
                        {familyMembers.map((m, idx) => (
                          <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center bg-slate-50 dark:bg-[#17233b] p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                            <input
                              type="text"
                              placeholder="Member Name"
                              value={m.name || ""}
                              onChange={(e) => updateFamilyMember(idx, "name", e.target.value)}
                              className="sm:col-span-5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111a2e] text-sm"
                            />
                            <input
                              type="text"
                              placeholder="Relation (e.g., Spouse)"
                              value={m.relation || ""}
                              onChange={(e) => updateFamilyMember(idx, "relation", e.target.value)}
                              className="sm:col-span-4 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111a2e] text-sm"
                            />
                            <input
                              type="number"
                              placeholder="Age"
                              value={m.age || ""}
                              onChange={(e) => updateFamilyMember(idx, "age", e.target.value)}
                              className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111a2e] text-sm"
                            />
                            <button
                              type="button"
                              onClick={() => removeFamilyMember(idx)}
                              className="sm:col-span-1 p-2 rounded-lg bg-red-600 hover:bg-red-700 text-white flex justify-center"
                              title="Remove"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Vehicles */}
                  <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
                        <Car size={16} /> Vehicles / Parking ({vehicles.length})
                      </h4>
                      <button
                        type="button"
                        onClick={addVehicle}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-[#0f766e] dark:text-teal-300 border border-teal-200 dark:border-teal-800 text-xs font-semibold hover:bg-teal-100 transition"
                      >
                        <Plus size={14} /> Add Vehicle
                      </button>
                    </div>

                    {vehicles.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400 italic">No vehicles registered yet.</p>
                    ) : (
                      <div className="space-y-2.5">
                        {vehicles.map((v, idx) => (
                          <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center bg-slate-50 dark:bg-[#17233b] p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                            <input
                              type="text"
                              placeholder="Vehicle No (e.g., GJ05AB1234)"
                              value={v.number || ""}
                              onChange={(e) => updateVehicle(idx, "number", e.target.value)}
                              className="sm:col-span-7 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111a2e] text-sm uppercase"
                            />
                            <select
                              value={v.type || "Car"}
                              onChange={(e) => updateVehicle(idx, "type", e.target.value)}
                              className="sm:col-span-4 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111a2e] text-sm"
                            >
                              <option value="Car">Car</option>
                              <option value="Bike">Two-Wheeler</option>
                              <option value="EV">EV</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => removeVehicle(idx)}
                              className="sm:col-span-1 p-2 rounded-lg bg-red-600 hover:bg-red-700 text-white flex justify-center"
                              title="Remove"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      disabled={saving}
                      type="submit"
                      className="w-full sm:w-auto bg-[#0f766e] hover:bg-[#134e4a] text-white font-semibold py-3 px-8 rounded-xl shadow-sm transition active:scale-[0.99] disabled:opacity-50 text-sm sm:text-base"
                    >
                      {saving ? "SAVING DATA..." : "UPDATE PROFILE NOW"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </section>
        </main>
      </div>
    </HOAHeaderNavbar>
  );
};

export default Profile;
