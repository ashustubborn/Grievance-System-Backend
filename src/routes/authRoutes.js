import { Router } from "express";

import {
  register,
  verifyOtp,
  resendOtp,
  login,
  refreshToken,
  forgotPassword,
  verifyForgotOtp,
  resetPassword,
  logout,
} from "../controllers/authController.js";

import { authenticate } from "../middlewares/authMiddleware.js";

import {
  validateRegister,
  validateLogin,
  validateOtp,
  validateEmail,
  validateResetPassword,
} from "../validators/authValidator.js";

const router = Router();

// ── Public ──────────────────────────────────────────────────
router.post("/register",           validateRegister,      register);
router.post("/verify-otp",         validateOtp,           verifyOtp);
router.post("/resend-otp",         validateEmail,         resendOtp);
router.post("/login",              validateLogin,         login);
router.post("/refresh-token",                             refreshToken);
router.post("/forgot-password",    validateEmail,         forgotPassword);
router.post("/verify-forgot-otp",  validateOtp,           verifyForgotOtp);
router.post("/reset-password",     validateResetPassword, resetPassword);

// ── Protected ────────────────────────────────────────────────
router.post("/logout", authenticate, logout);

export default router;
