import React, { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import { Eye, EyeOff } from "lucide-react"; // 👁️ icon
import { API_BASE_URL } from "../api/axios";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false); // 👁️ toggle
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const { setUser } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (res.ok) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("role", data.role);
        setUser({ token: data.token, role: data.role });

        // Role-based navigation
        if (data.role === "superadmin") {
          navigate("/dashboard");
        } else if (data.role === "admin") {
          navigate("/admin-dashboard");
        } else if (data.role === "resident") {
          navigate("/resident-dashboard");
        } else {
          setError("Unknown role!");
        }
      } else {
        setError(data.message || "Invalid email or password");
      }
    } catch (err) {
      console.error(err);
      setError("Server error! Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center px-4 py-8 bg-[#f4f7f9] dark:bg-[#0b1220]">
      {/* Background Image */}
      <img
        src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1600&q=80"
        alt="HOA"
        className="absolute inset-0 w-full h-full object-cover z-0"
      />

      {/* Civic Teal Overlay */}
      <div className="absolute inset-0 bg-[#134e4a]/75 z-10"></div>

      {/* Card */}
      <div className="relative z-20 w-full max-w-md bg-white dark:bg-[#111a2e] rounded-2xl shadow-2xl p-6 sm:p-10 border border-slate-200 dark:border-slate-800 flex flex-col justify-center">
        <div className="flex items-center justify-center gap-2.5 mb-3">
          <div className="w-9 h-9 rounded-xl bg-[#0f766e] text-white flex items-center justify-center font-extrabold text-sm">
            HC
          </div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-600 dark:text-slate-300 tracking-wide">
            HOA CONNECT SYSTEM
          </h1>
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-center text-[#0f766e] dark:text-teal-300 mb-6">
          Sign In
        </h2>

        {error && (
          <div className="bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 px-4 py-2.5 mb-4 rounded-xl text-sm text-center font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          {/* Email */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              placeholder="admin@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-[#0f766e] outline-none text-sm sm:text-base"
              required
            />
          </div>

          {/* Password with Eye Icon */}
          <div className="relative">
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              Password
            </label>

            <input
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-[#0f766e] outline-none text-sm sm:text-base pr-11"
              required
            />

            {/* Eye Icon */}
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-[36px] text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              aria-label="Toggle password visibility"
            >
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>

          {/* Forgot Password */}
          <div className="text-right">
            <button
              type="button"
              onClick={() => navigate("/forgot-password")}
              className="text-sm text-[#0f766e] dark:text-teal-300 font-semibold hover:underline"
            >
              Forgot Password?
            </button>
          </div>

          {/* Login Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#0f766e] hover:bg-[#134e4a] text-white py-3 rounded-xl font-semibold transition shadow-sm text-base disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Login"}
          </button>
        </form>

        {/* Register */}
        <p className="text-sm text-center text-slate-500 dark:text-slate-400 mt-6">
          Don’t have an account?{" "}
          <button
            onClick={() => navigate("/")}
            className="text-[#0f766e] dark:text-teal-300 font-bold hover:underline"
          >
            Register Here
          </button>
        </p>
      </div>
    </div>
  );
};

export default Login;
