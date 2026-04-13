import { Router } from "express";

import {
  getCategories,
  raiseComplaint,
  getMyComplaints,
  getMyComplaintById,
  getAdminComplaints,
  getAdminComplaintById,
  updateStatus,
} from "../controllers/complaintController.js";

import { authenticate }   from "../middlewares/authMiddleware.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";

import {
  validateCreateComplaint,
  validateUpdateStatus,
} from "../validators/complaintValidator.js";

const router = Router();

// All complaint routes require a valid JWT
router.use(authenticate);

// ── Shared (any authenticated role) ─────────────────────────
router.get("/categories", getCategories);

// ── Student Routes ───────────────────────────────────────────
router.post("/",        authorizeRoles("student"), validateCreateComplaint, raiseComplaint);
router.get( "/my",      authorizeRoles("student"), getMyComplaints);
router.get( "/my/:id",  authorizeRoles("student"), getMyComplaintById);

// ── Admin Routes ─────────────────────────────────────────────
router.get(   "/admin",              authorizeRoles("admin"), getAdminComplaints);
router.get(   "/admin/:id",          authorizeRoles("admin"), getAdminComplaintById);
router.patch( "/admin/:id/status",   authorizeRoles("admin"), validateUpdateStatus, updateStatus);

export default router;
