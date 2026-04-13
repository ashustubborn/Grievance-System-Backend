import bcrypt        from "bcryptjs";
import "dotenv/config";

import {
  findUserByEmail,
  findUserByRefreshToken,
  createUser,
  saveOtp,
  clearOtp,
  markUserVerified,
  saveRefreshToken,
  clearRefreshToken,
  updatePassword,
} from "../models/userModel.js";

import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from "../utils/generateToken.js";

import { generateOtp, getOtpExpiry } from "../utils/generateOtp.js";
import { sendOtpEmail }              from "../utils/sendEmail.js";

// ── Private Helpers ───────────────────────────────────────────

const OTP_COOLDOWN_SEC = 60;

/** Returns seconds remaining in cooldown, or null if cooldown is over */
const getOtpCooldownWait = (user) => {
  if (!user.otp_expires_at) return null;
  const expiryMins  = parseInt(process.env.OTP_EXPIRY_MINUTES) || 5;
  const issuedAt    = new Date(new Date(user.otp_expires_at).getTime() - expiryMins * 60 * 1000);
  const elapsed     = (Date.now() - issuedAt) / 1000;
  return elapsed < OTP_COOLDOWN_SEC ? Math.ceil(OTP_COOLDOWN_SEC - elapsed) : null;
};

/** Validate OTP — returns { valid: true } or { valid: false, reason } */
const checkOtp = (user, otp) => {
  if (!user.otp || !user.otp_expires_at) return { valid: false, reason: "no_otp"  };
  if (new Date() > new Date(user.otp_expires_at)) return { valid: false, reason: "expired" };
  if (user.otp !== otp)                  return { valid: false, reason: "invalid" };
  return { valid: true };
};

const OTP_ERRORS = {
  no_otp:  "No OTP found. Please request a new one.",
  expired: "OTP has expired. Please request a new one.",
  invalid: "Invalid OTP.",
};

// ═════════════════════════════════════════════════════════════
// REGISTER
// POST /api/auth/register
// ═════════════════════════════════════════════════════════════
export const register = async (req, res) => {
  try {
    const { name, email, password, role, mobile } = req.body;

    const existing = await findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ success: false, message: "Email is already registered." });
    }

    const password_hash = await bcrypt.hash(password, 12);
    await createUser({ name, email, password_hash, role, mobile });

    const otp = generateOtp();
    await saveOtp(email, otp, getOtpExpiry());
    await sendOtpEmail(email, otp, "verification");

    return res.status(201).json({
      success: true,
      message: "Registered successfully. An OTP has been sent to your email.",
    });
  } catch (err) {
    console.error("register:", err.message);
    return res.status(500).json({ success: false, message: "Registration failed. Please try again." });
  }
};

// ═════════════════════════════════════════════════════════════
// VERIFY OTP  (after registration)
// POST /api/auth/verify-otp
// ═════════════════════════════════════════════════════════════
export const verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    const user = await findUserByEmail(email);
    if (!user) return res.status(404).json({ success: false, message: "User not found." });

    if (user.is_verified) {
      return res.status(400).json({ success: false, message: "Email is already verified." });
    }

    const { valid, reason } = checkOtp(user, otp);
    if (!valid) return res.status(400).json({ success: false, message: OTP_ERRORS[reason] });

    await markUserVerified(email);
    await clearOtp(email);

    return res.status(200).json({
      success: true,
      message: "Email verified successfully. You can now log in.",
    });
  } catch (err) {
    console.error("verifyOtp:", err.message);
    return res.status(500).json({ success: false, message: "OTP verification failed." });
  }
};

// ═════════════════════════════════════════════════════════════
// RESEND OTP
// POST /api/auth/resend-otp
// ═════════════════════════════════════════════════════════════
export const resendOtp = async (req, res) => {
  try {
    const { email } = req.body;

    const user = await findUserByEmail(email);
    if (!user) return res.status(404).json({ success: false, message: "User not found." });

    if (user.is_verified) {
      return res.status(400).json({ success: false, message: "Email is already verified." });
    }

    const wait = getOtpCooldownWait(user);
    if (wait) {
      return res.status(429).json({
        success: false,
        message: `Please wait ${wait} second(s) before requesting a new OTP.`,
      });
    }

    const otp = generateOtp();
    await saveOtp(email, otp, getOtpExpiry());
    await sendOtpEmail(email, otp, "verification");

    return res.status(200).json({ success: true, message: "A new OTP has been sent to your email." });
  } catch (err) {
    console.error("resendOtp:", err.message);
    return res.status(500).json({ success: false, message: "Failed to resend OTP." });
  }
};

// ═════════════════════════════════════════════════════════════
// LOGIN
// POST /api/auth/login
// ═════════════════════════════════════════════════════════════
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ success: false, message: "Invalid email or password." });
    }

    if (!user.is_verified) {
      return res.status(403).json({
        success: false,
        message: "Email not verified. Please verify your email before logging in.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: "Invalid email or password." });
    }

    const payload      = { id: user.id, email: user.email, role: user.role };
    const accessToken  = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    await saveRefreshToken(user.id, refreshToken);

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      data: {
        user: {
          id:     user.id,
          name:   user.name,
          email:  user.email,
          role:   user.role,
          mobile: user.mobile ?? null,
        },
        accessToken,
        refreshToken,
      },
    });
  } catch (err) {
    console.error("login:", err.message);
    return res.status(500).json({ success: false, message: "Login failed. Please try again." });
  }
};

// ═════════════════════════════════════════════════════════════
// REFRESH TOKEN
// POST /api/auth/refresh-token
// ═════════════════════════════════════════════════════════════
export const refreshToken = async (req, res) => {
  try {
    const { refreshToken: token } = req.body;
    if (!token) {
      return res.status(400).json({ success: false, message: "Refresh token is required." });
    }

    // Verify signature & expiry
    try { verifyRefreshToken(token); }
    catch {
      return res.status(401).json({ success: false, message: "Invalid or expired refresh token." });
    }

    // Must exist in DB (prevents token reuse after logout)
    const user = await findUserByRefreshToken(token);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Refresh token not recognised. Please log in again.",
      });
    }

    const payload     = { id: user.id, email: user.email, role: user.role };
    const newAccess   = generateAccessToken(payload);
    const newRefresh  = generateRefreshToken(payload);

    // Rotate refresh token
    await saveRefreshToken(user.id, newRefresh);

    return res.status(200).json({
      success: true,
      message: "Token refreshed successfully.",
      data: { accessToken: newAccess, refreshToken: newRefresh },
    });
  } catch (err) {
    console.error("refreshToken:", err.message);
    return res.status(500).json({ success: false, message: "Token refresh failed." });
  }
};

// ═════════════════════════════════════════════════════════════
// FORGOT PASSWORD  — send OTP
// POST /api/auth/forgot-password
// ═════════════════════════════════════════════════════════════
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await findUserByEmail(email);

    // Security: always return same message regardless of whether email exists
    if (!user) {
      return res.status(200).json({
        success: true,
        message: "If this email is registered, an OTP has been sent.",
      });
    }

    const wait = getOtpCooldownWait(user);
    if (wait) {
      return res.status(429).json({
        success: false,
        message: `Please wait ${wait} second(s) before requesting a new OTP.`,
      });
    }

    const otp = generateOtp();
    await saveOtp(email, otp, getOtpExpiry());
    await sendOtpEmail(email, otp, "forgot_password");

    return res.status(200).json({
      success: true,
      message: "If this email is registered, an OTP has been sent.",
    });
  } catch (err) {
    console.error("forgotPassword:", err.message);
    return res.status(500).json({ success: false, message: "Failed to process request." });
  }
};

// ═════════════════════════════════════════════════════════════
// VERIFY FORGOT PASSWORD OTP
// POST /api/auth/verify-forgot-otp
// ═════════════════════════════════════════════════════════════
export const verifyForgotOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    const user = await findUserByEmail(email);
    if (!user) return res.status(404).json({ success: false, message: "User not found." });

    const { valid, reason } = checkOtp(user, otp);
    if (!valid) return res.status(400).json({ success: false, message: OTP_ERRORS[reason] });

    // OTP is valid — do NOT clear it yet; cleared after password reset
    return res.status(200).json({
      success: true,
      message: "OTP verified. You may now reset your password.",
    });
  } catch (err) {
    console.error("verifyForgotOtp:", err.message);
    return res.status(500).json({ success: false, message: "OTP verification failed." });
  }
};

// ═════════════════════════════════════════════════════════════
// RESET PASSWORD
// POST /api/auth/reset-password
// ═════════════════════════════════════════════════════════════
export const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    const user = await findUserByEmail(email);
    if (!user) return res.status(404).json({ success: false, message: "User not found." });

    const { valid, reason } = checkOtp(user, otp);
    if (!valid) return res.status(400).json({ success: false, message: OTP_ERRORS[reason] });

    const password_hash = await bcrypt.hash(newPassword, 12);
    await updatePassword(email, password_hash);
    await clearOtp(email);
    await clearRefreshToken(user.id);   // invalidate all active sessions

    return res.status(200).json({
      success: true,
      message: "Password reset successfully. Please log in with your new password.",
    });
  } catch (err) {
    console.error("resetPassword:", err.message);
    return res.status(500).json({ success: false, message: "Password reset failed." });
  }
};

// ═════════════════════════════════════════════════════════════
// LOGOUT
// POST /api/auth/logout   (protected)
// ═════════════════════════════════════════════════════════════
export const logout = async (req, res) => {
  try {
    await clearRefreshToken(req.user.id);
    return res.status(200).json({ success: true, message: "Logged out successfully." });
  } catch (err) {
    console.error("logout:", err.message);
    return res.status(500).json({ success: false, message: "Logout failed." });
  }
};
