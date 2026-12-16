import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { API_BASE_URL } from "../api/axios";

const ForgotPassword = () => {
  const [step, setStep] = useState(1); // 1 = request OTP, 2 = verify OTP & reset
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const navigate = useNavigate();

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/auth/forgot-password/request-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (res.ok) {
        setSuccess(data.message || "OTP sent to your registered email.");
        setStep(2);
      } else {
        setError(data.message || "Failed to send OTP");
      }
    } catch (err) {
      console.error(err);
      setError("Server error! Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          otp,
          newPassword,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setSuccess("Password updated successfully. Redirecting to login...");
        setTimeout(() => navigate("/login"), 1500);
      } else {
        setError(data.message || "Failed to update password");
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
          {step === 1 ? "Forgot Password" : "Verify OTP & Reset"}
        </h2>

        {/* Error */}
        {error && (
          <div className="bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 px-4 py-2.5 mb-4 rounded-xl text-sm text-center font-medium">
            {error}
          </div>
        )}

        {/* Success */}
        {success && (
          <div className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 px-4 py-2.5 mb-4 rounded-xl text-sm text-center font-medium">
            {success}
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handleRequestOtp} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                placeholder="resident@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-[#0f766e] outline-none text-sm sm:text-base"
                required
              />
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                We will send a 6-digit verification code to this email.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#0f766e] hover:bg-[#134e4a] text-white py-3 rounded-xl font-semibold transition shadow-sm text-base disabled:opacity-60"
            >
              {loading ? "Sending OTP..." : "Send Verification OTP"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                6-Digit OTP
              </label>
              <input
                type="text"
                placeholder="Enter 6-digit OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                minLength={6}
                maxLength={6}
                className="w-full px-4 py-2.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-[#0f766e] outline-none text-base tracking-widest"
                required
              />
            </div>

            <div className="relative">
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                New Password
              </label>

              <input
                type={showPassword ? "text" : "password"}
                placeholder="Minimum 6 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={6}
                className="w-full px-4 py-2.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#17233b] text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-[#0f766e] outline-none text-sm sm:text-base pr-11"
                required
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-[36px] text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#0f766e] hover:bg-[#134e4a] text-white py-3 rounded-xl font-semibold transition shadow-sm text-base disabled:opacity-60"
            >
              {loading ? "Updating..." : "Update Password"}
            </button>

            <div className="flex justify-between text-sm">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-slate-600 dark:text-slate-300 hover:underline"
              >
                Change Email
              </button>
              <button
                type="button"
                onClick={handleRequestOtp}
                disabled={loading}
                className="text-[#0f766e] dark:text-teal-300 font-semibold hover:underline"
              >
                Resend OTP
              </button>
            </div>
          </form>
        )}

        {/* Back to Login */}
        <p className="text-sm text-center text-slate-500 dark:text-slate-400 mt-6">
          Remembered your password?{" "}
          <button
            onClick={() => navigate("/login")}
            className="text-[#0f766e] dark:text-teal-300 font-bold hover:underline"
          >
            Back to Login
          </button>
        </p>
      </div>
    </div>
  );
};

export default ForgotPassword;
