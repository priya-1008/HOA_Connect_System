const jwt = require("jsonwebtoken");
const User = require("../models/User");
const sendEmail = require("../utils/sendEmail");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");

const protect = async (req, res, next) => {
  try {
    const token =
      req.headers.authorization && req.headers.authorization.split(" ")[1];
    if (!token) {
      return res
        .status(401)
        .json({ message: "No token, Authorization Denied!" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
    const user = await User.findById(decoded.id).select("-password");
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    // expose user data
    req.user = {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      phoneNo: user.phoneNo,
      houseNumber: user.houseNumber,
      community: user.community,
      isResident: user.isResident,
    };

    next();
  } catch (err) {
    return res
      .status(401)
      .json({ message: "Token is not valid!", error: err.message });
  }
};

const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: "Forbidden: Access denied" });
    }
    next();
  };
};

const requestPasswordResetOtp = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }) || await User.findOne({ email: email.trim() });
    if (!user) {
      // Return generic success to prevent account enumeration
      return res.status(200).json({
        success: true,
        message: "If an account exists for this email, a verification OTP has been sent.",
      });
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = crypto.createHash("sha256").update(otp).digest("hex");

    user.resetOtpHash = otpHash;
    user.resetOtpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    await user.save();

    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      return res.status(503).json({
        message: "Email service is not configured on the server.",
      });
    }

    await sendEmail(
      user.email,
      "HOA Connect - Password Reset OTP",
      `<div style="font-family:sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #e5e7eb;border-radius:12px;">
        <h2 style="color:#0f766e;margin-top:0;">Password Reset Verification</h2>
        <p>Hello ${user.name},</p>
        <p>Use the following 6-digit OTP to reset your HOA Connect password. It expires in <strong>10 minutes</strong>.</p>
        <div style="font-size:28px;font-weight:bold;letter-spacing:6px;background:#f0fdfa;color:#0f766e;padding:12px 20px;border-radius:8px;text-align:center;margin:20px 0;">
          ${otp}
        </div>
        <p style="color:#6b7280;font-size:13px;">If you did not request this, please ignore this email.</p>
      </div>`
    );

    return res.status(200).json({
      success: true,
      message: "If an account exists for this email, a verification OTP has been sent.",
    });
  } catch (error) {
    console.error("OTP request error:", error);
    return res.status(500).json({ message: "Failed to send OTP. Please try again." });
  }
};

const forgotPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      return res.status(400).json({
        message: "Email, OTP, and new password are required",
      });
    }

    if (String(newPassword).length < 6) {
      return res.status(400).json({
        message: "New password must be at least 6 characters long",
      });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }) || await User.findOne({ email: email.trim() });

    if (!user || !user.resetOtpHash || !user.resetOtpExpires) {
      return res.status(400).json({
        message: "Invalid or expired OTP",
      });
    }

    if (user.resetOtpExpires.getTime() < Date.now()) {
      user.resetOtpHash = undefined;
      user.resetOtpExpires = undefined;
      await user.save();
      return res.status(400).json({
        message: "OTP has expired. Please request a new one.",
      });
    }

    const providedHash = crypto.createHash("sha256").update(String(otp).trim()).digest("hex");
    if (providedHash !== user.resetOtpHash) {
      return res.status(400).json({
        message: "Invalid or expired OTP",
      });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.resetOtpHash = undefined;
    user.resetOtpExpires = undefined;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Password updated successfully. Please login with your new password.",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = { protect, authorizeRoles, requestPasswordResetOtp, forgotPassword };
