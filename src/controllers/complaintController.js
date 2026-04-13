import {
  getAllCategories,
  getCategoryById,
  createComplaint,
  getComplaintsByStudent,
  getComplaintById,
  getComplaintsForAdmin,
  updateComplaintStatus,
} from "../models/complaintModel.js";

// ═════════════════════════════════════════════════════════════
// GET CATEGORIES
// GET /api/complaints/categories  (any authenticated user)
// ═════════════════════════════════════════════════════════════
export const getCategories = async (req, res) => {
  try {
    const categories = await getAllCategories();
    return res.status(200).json({ success: true, data: categories });
  } catch (err) {
    console.error("getCategories:", err.message);
    return res.status(500).json({ success: false, message: "Failed to fetch categories." });
  }
};

// ═════════════════════════════════════════════════════════════
// RAISE COMPLAINT
// POST /api/complaints/   (student only)
// ═════════════════════════════════════════════════════════════
export const raiseComplaint = async (req, res) => {
  try {
    const student_id              = req.user.id;
    const { category_id, title, description } = req.body;

    const category = await getCategoryById(category_id);
    if (!category) {
      return res.status(404).json({ success: false, message: "Selected category does not exist." });
    }

    const id = await createComplaint({
      student_id,
      category_id,
      title:       title.trim(),
      description: description.trim(),
    });

    return res.status(201).json({
      success: true,
      message: "Complaint raised successfully.",
      data: { id },
    });
  } catch (err) {
    console.error("raiseComplaint:", err.message);
    return res.status(500).json({ success: false, message: "Failed to raise complaint." });
  }
};

// ═════════════════════════════════════════════════════════════
// GET MY COMPLAINTS  (list)
// GET /api/complaints/my   (student only)
// ═════════════════════════════════════════════════════════════
export const getMyComplaints = async (req, res) => {
  try {
    const complaints = await getComplaintsByStudent(req.user.id);
    return res.status(200).json({ success: true, data: complaints });
  } catch (err) {
    console.error("getMyComplaints:", err.message);
    return res.status(500).json({ success: false, message: "Failed to fetch your complaints." });
  }
};

// ═════════════════════════════════════════════════════════════
// GET MY COMPLAINT BY ID  (single)
// GET /api/complaints/my/:id   (student only)
// ═════════════════════════════════════════════════════════════
export const getMyComplaintById = async (req, res) => {
  try {
    const complaint = await getComplaintById(req.params.id);

    if (!complaint) {
      return res.status(404).json({ success: false, message: "Complaint not found." });
    }

    // Students can only view their own complaints
    if (complaint.student_id !== req.user.id) {
      return res.status(403).json({ success: false, message: "Access denied." });
    }

    return res.status(200).json({ success: true, data: complaint });
  } catch (err) {
    console.error("getMyComplaintById:", err.message);
    return res.status(500).json({ success: false, message: "Failed to fetch complaint." });
  }
};

// ═════════════════════════════════════════════════════════════
// GET ADMIN COMPLAINTS  (list)
// GET /api/complaints/admin   (admin only)
// ═════════════════════════════════════════════════════════════
export const getAdminComplaints = async (req, res) => {
  try {
    const complaints = await getComplaintsForAdmin(req.user.id);
    return res.status(200).json({ success: true, data: complaints });
  } catch (err) {
    console.error("getAdminComplaints:", err.message);
    return res.status(500).json({ success: false, message: "Failed to fetch complaints." });
  }
};

// ═════════════════════════════════════════════════════════════
// GET ADMIN COMPLAINT BY ID  (single)
// GET /api/complaints/admin/:id   (admin only)
// ═════════════════════════════════════════════════════════════
export const getAdminComplaintById = async (req, res) => {
  try {
    const complaint = await getComplaintById(req.params.id);

    if (!complaint) {
      return res.status(404).json({ success: false, message: "Complaint not found." });
    }

    // Admin can only access complaints from their assigned category or unassigned categories
    const canAccess =
      complaint.category_admin_id === req.user.id ||
      complaint.category_admin_id === null;

    if (!canAccess) {
      return res.status(403).json({
        success: false,
        message: "This complaint is not assigned to you.",
      });
    }

    return res.status(200).json({ success: true, data: complaint });
  } catch (err) {
    console.error("getAdminComplaintById:", err.message);
    return res.status(500).json({ success: false, message: "Failed to fetch complaint." });
  }
};

// ═════════════════════════════════════════════════════════════
// UPDATE COMPLAINT STATUS
// PATCH /api/complaints/admin/:id/status   (admin only)
// ═════════════════════════════════════════════════════════════
export const updateStatus = async (req, res) => {
  try {
    const { status, admin_remark } = req.body;

    const complaint = await getComplaintById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: "Complaint not found." });
    }

    // Admin can only update complaints from their assigned category or unassigned
    const canAccess =
      complaint.category_admin_id === req.user.id ||
      complaint.category_admin_id === null;

    if (!canAccess) {
      return res.status(403).json({
        success: false,
        message: "You are not assigned to this complaint.",
      });
    }

    await updateComplaintStatus({
      id:          complaint.id,
      status,
      admin_remark: admin_remark?.trim() ?? null,
      reviewed_by: req.user.id,
    });

    return res.status(200).json({
      success: true,
      message: `Complaint status updated to '${status}'.`,
    });
  } catch (err) {
    console.error("updateStatus:", err.message);
    return res.status(500).json({ success: false, message: "Failed to update complaint status." });
  }
};
