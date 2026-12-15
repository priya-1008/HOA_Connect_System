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
    <div className="relative min-h-screen flex items-center justify-center">
      {/* Background Image */}
      <img
        src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1600&q=80"
        alt="HOA"
        className="absolute inset-0 w-full h-screen object-cover z-0"
      />

      {/* Overlay */}
      <div className="absolute inset-0 bg-blue-900 bg-opacity-50 z-10"></div>

      {/* Card */}
      <div className="relative z-20 w-full max-w-xl min-h-[560px] bg-white rounded-2xl shadow-xl p-12 border flex flex-col justify-center">
        <h1 className="text-4xl font-bold text-center text-gray-400 mb-4">
          HOA CONNECT SYSTEM
        </h1>
        <h2 className="text-3xl font-bold text-center text-teal-700 mb-6">
          {step === 1 ? "Forgot Password" : "Verify OTP & Reset"}
        </h2>

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-400 text-red-700 px-4 py-2 mb-4 rounded-lg text-center">
            {error}
          </div>
        )}

        {/* Success */}
        {success && (
          <div className="bg-green-50 border border-green-400 text-green-700 px-4 py-2 mb-4 rounded-lg text-center">
            {success}
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handleRequestOtp} className="space-y-6">
            <div>
              <label className="block text-lg font-medium text-gray-700 mb-2">
                Email Address
              </label>
              <input
                type="email"
                placeholder="resident@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-600 text-lg"
                required
              />
              <p className="text-sm text-gray-500 mt-2">
                We will send a 6-digit verification code to this email.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-teal-700 text-white py-3 rounded-lg font-semibold hover:bg-teal-800 transition shadow-md text-lg"
            >
              {loading ? "Sending OTP..." : "Send Verification OTP"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-6">
            <div>
              <label className="block text-lg font-medium text-gray-700 mb-2">
                6-Digit OTP
              </label>
              <input
                type="text"
                placeholder="Enter 6-digit OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                minLength={6}
                maxLength={6}
                className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-600 text-lg tracking-widest"
                required
              />
            </div>

            <div className="relative">
              <label className="block text-lg font-medium text-gray-700 mb-2">
                New Password
              </label>

              <input
                type={showPassword ? "text" : "password"}
                placeholder="Minimum 6 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={6}
                className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-600 text-lg pr-12"
                required
              />

              <span
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-[52px] cursor-pointer text-gray-500 hover:text-gray-700"
              >
                {showPassword ? <EyeOff size={22} /> : <Eye size={22} />}
              </span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-teal-700 text-white py-3 rounded-lg font-semibold hover:bg-teal-800 transition shadow-md text-lg"
            >
              {loading ? "Updating..." : "Update Password"}
            </button>

            <div className="flex justify-between text-sm">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-gray-600 hover:underline"
              >
                Change Email
              </button>
              <button
                type="button"
                onClick={handleRequestOtp}
                disabled={loading}
                className="text-teal-700 font-semibold hover:underline"
              >
                Resend OTP
              </button>
            </div>
          </form>
        )}

        {/* Back to Login */}
        <p className="text-md text-center text-gray-500 mt-8">
          Remembered your password?{" "}
          <button
            onClick={() => navigate("/login")}
            className="text-blue-600 font-bold hover:underline"
          >
            Back to Login
          </button>
        </p>
      </div>
    </div>
  );
};

export default ForgotPassword;
