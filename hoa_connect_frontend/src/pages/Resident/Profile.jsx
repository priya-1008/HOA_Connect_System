import React, { useEffect, useState, useMemo } from "react";
import { API_BASE_URL } from "../../api/axios";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { User, Mail, Phone, Home, Calendar, BadgeCheck, ShieldCheck } from "lucide-react"; 
import HOAHeaderNavbar from "./HOAHeaderNavbar";

const Profile = () => {
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phoneNo: "",
    houseNumber: "",
  });

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  // ===================== FRIENDLY AVATAR (Lorelei Style) ==========================
  const avatarUrl = useMemo(() => {
    if (!form.name) return "https://api.dicebear.com/7.x/lorelei/svg?seed=Lucky";
    return `https://api.dicebear.com/7.x/lorelei/svg?seed=${encodeURIComponent(form.name)}&backgroundColor=b6e3f4,c0aede,d1d4f9`;
  }, [form.name]);

  // ===================== FETCH PROFILE ==========================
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
        });
      } catch (err) {
        setError("Unable to fetch profile details.");
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [navigate]);

  // ===================== UPDATE PROFILE (FIXED API PAYLOAD) ==========================
  const handleUpdate = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("token");
    
    try {
      setSaving(true);
      setError(""); 
      setSuccess("");

      // CRITICAL FIX: Ensure keys match your Backend Controller's req.body
      const payload = {
        name: form.name,
        email: form.email,
        phoneNo: form.phoneNo,      // If backend fails, try changing this to 'phone'
        houseNumber: form.houseNumber // If backend fails, try changing this to 'house'
      };

      const res = await axios.put(`${API_BASE_URL}/resident/updateprofile`, 
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // If the response contains the updated data, sync it back to the state
      if (res.data) {
        setSuccess("Profile updated successfully!");
        // Optional: Refresh local state with updated data from server
        // setProfile(res.data.updatedProfile || res.data.profile); 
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

  return (
    <HOAHeaderNavbar>
      <div className="min-h-full bg-[#f4f7f9] dark:bg-[#0b1220] p-4 sm:p-6 lg:p-8">
        <main className="max-w-5xl mx-auto">
          <section className="w-full space-y-6">
            {/* 1. TOP PROFILE HEADER */}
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
                    {profile?.role || "Resident"}
                  </span>
                  <p className="text-slate-600 dark:text-slate-300 font-semibold text-sm flex items-center gap-1.5">
                    <Calendar size={16} className="text-[#0f766e] dark:text-teal-300" />
                    Joined: {profile ? new Date(profile.createdAt).toLocaleDateString() : "--/--/----"}
                  </p>
                </div>
              </div>
            </div>

            {/* 2. MAIN ACCOUNT SETTINGS */}
            <div className="bg-white dark:bg-[#111a2e] rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="bg-[#134e4a] dark:bg-[#0d1526] px-6 py-4">
                <h3 className="text-lg sm:text-xl font-bold text-white tracking-wide flex items-center gap-2.5">
                  <ShieldCheck size={22} /> Account Settings
                </h3>
              </div>

              <div className="p-5 sm:p-8">
                {loading && <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Loading profile...</p>}
                {error && <div className="mb-5 bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 p-3.5 rounded-xl text-center font-semibold text-sm border border-red-200 dark:border-red-800">{error}</div>}
                {success && <div className="mb-5 bg-teal-50 dark:bg-teal-950/50 text-[#0f766e] dark:text-teal-300 p-3.5 rounded-xl text-center font-semibold text-sm border border-teal-200 dark:border-teal-800">{success}</div>}

                <form onSubmit={handleUpdate} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {[
                      { label: "Full Name", name: "name", icon: <User size={18}/>, value: form.name },
                      { label: "Email Address", name: "email", icon: <Mail size={18}/>, value: form.email },
                      { label: "Phone Number", name: "phoneNo", icon: <Phone size={18}/>, value: form.phoneNo },
                      { label: "House / Unit No", name: "houseNumber", icon: <Home size={18}/>, value: form.houseNumber },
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