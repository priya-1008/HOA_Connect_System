import React, { useState, useEffect } from "react";
import { API_BASE_URL } from "../../api/axios";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const Register = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phoneNo: "",
    houseNumber: "",
    role: "resident",
    residentType: "owner",
    communityId: "",
  });

  const [loading, setLoading] = useState(false);
  const [communities, setCommunities] = useState([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loadingCommunities, setLoadingCommunities] = useState(false);

  const fetchCommunities = async () => {
    try {
      setLoadingCommunities(true);

      const res = await axios.get(`${API_BASE_URL}/superadmin/getcommunities`);

      const list = Array.isArray(res.data?.communities)
        ? res.data.communities
        : Array.isArray(res.data)
        ? res.data
        : [];

      setCommunities(list);

      if (list.length > 0 && !form.communityId) {
        setForm((prev) => ({ ...prev, communityId: list[0]._id }));
      }

      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load communities. Please try again."
      );
      setCommunities([]);
    } finally {
      setLoadingCommunities(false);
    }
  };

  useEffect(() => {
    fetchCommunities();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
    setError("");
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const payload = {
        name: form.name,
        email: form.email,
        password: form.password,
        phoneNo: form.phoneNo,
        houseNumber: form.houseNumber,
        communityId: form.communityId,
        residentType: form.residentType,
        role: "resident",
      };

      const response = await axios.post(
        `${API_BASE_URL}/resident/register`,
        payload
      );

      if (response.data) {
        setSuccess(
          response.data.message ||
            "Registration submitted! Please wait for HOA Admin approval."
        );
        setTimeout(() => navigate("/login"), 2000);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-[#f4f7f9] dark:bg-[#0b1220]">
      {/* LEFT IMAGE (Desktop) */}
      <div className="hidden lg:block lg:w-1/2 lg:min-h-screen relative">
        <img
          src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1600&q=80"
          alt="HOA"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-[#134e4a]/70"></div>
        <div className="relative z-10 h-full p-12 flex flex-col justify-between text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0d9488] flex items-center justify-center font-extrabold text-sm">
              HC
            </div>
            <span className="text-lg font-bold tracking-wide">HOA CONNECT SYSTEM</span>
          </div>
          <div className="max-w-md space-y-3">
            <h2 className="text-3xl font-extrabold leading-tight">
              Welcome to your community portal.
            </h2>
            <p className="text-teal-100 text-sm leading-relaxed">
              Manage maintenance dues, book amenities, track complaints, join meetings, and stay updated with your HOA.
            </p>
          </div>
          <div className="text-xs text-teal-200/80">HOA Connect System</div>
        </div>
      </div>

      {/* MOBILE TOP BRAND BANNER */}
      <div className="lg:hidden bg-[#134e4a] text-white px-5 py-5 flex items-center gap-3 shadow-md">
        <div className="w-9 h-9 rounded-xl bg-[#0d9488] flex items-center justify-center font-extrabold text-sm shrink-0">
          HC
        </div>
        <div>
          <h1 className="text-base font-bold tracking-wide">HOA CONNECT SYSTEM</h1>
          <p className="text-xs text-teal-100/80">Resident Registration</p>
        </div>
      </div>

      {/* RIGHT FORM */}
      <div className="w-full lg:w-1/2 flex-1 flex items-center justify-center bg-white dark:bg-[#111a2e] px-5 sm:px-10 py-8 lg:py-12">
        <div className="w-full max-w-md">
          <h1 className="hidden lg:block text-sm font-bold text-center text-slate-400 mb-2 tracking-wider">
            HOA CONNECT SYSTEM
          </h1>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-center text-[#0f766e] dark:text-teal-300 mb-6">
            Sign Up
          </h2>

          <form onSubmit={handleRegister} className="space-y-4 w-full">
            <div>
              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white rounded-xl text-sm sm:text-base focus:ring-2 focus:ring-[#0f766e] outline-none"
                placeholder="Enter your name"
              />
            </div>

            <div>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white rounded-xl text-sm sm:text-base focus:ring-2 focus:ring-[#0f766e] outline-none"
                placeholder="Enter your email"
              />
            </div>

            <div>
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white rounded-xl text-sm sm:text-base focus:ring-2 focus:ring-[#0f766e] outline-none"
                placeholder="Enter password"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                name="phoneNo"
                value={form.phoneNo}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white rounded-xl text-sm sm:text-base focus:ring-2 focus:ring-[#0f766e] outline-none"
                placeholder="Enter phone number"
              />
              <input
                type="text"
                name="houseNumber"
                value={form.houseNumber}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white rounded-xl text-sm sm:text-base focus:ring-2 focus:ring-[#0f766e] outline-none"
                placeholder="Enter house / flat number"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <select
                name="residentType"
                value={form.residentType}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white rounded-xl text-sm sm:text-base focus:ring-2 focus:ring-[#0f766e] outline-none"
              >
                <option value="owner">Owner</option>
                <option value="tenant">Tenant</option>
              </select>
              <select
                name="communityId"
                value={form.communityId}
                onChange={handleChange}
                required
                disabled={loadingCommunities}
                className="w-full px-4 py-3 border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white rounded-xl text-sm sm:text-base focus:ring-2 focus:ring-[#0f766e] outline-none"
              >
                <option value="">Select community</option>
                {communities.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {success && (
              <p className="text-[#0f766e] dark:text-teal-300 text-sm font-medium bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 px-4 py-2.5 rounded-xl text-center">
                {success}
              </p>
            )}

            {error && (
              <p className="text-red-700 dark:text-red-300 text-sm font-medium bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 px-4 py-2.5 rounded-xl text-center">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#0f766e] hover:bg-[#134e4a] text-white py-3 rounded-xl font-semibold text-base transition shadow-sm disabled:opacity-60"
            >
              {loading ? "Registering..." : "Register"}
            </button>
          </form>

          <p className="text-center text-sm text-slate-500 dark:text-slate-400 mt-6">
            Already have an account?{" "}
            <button
              onClick={() => navigate("/login")}
              className="text-[#0f766e] dark:text-teal-300 font-bold hover:underline"
            >
              Login Here
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
