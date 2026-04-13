const send400 = (res, message) =>
  res.status(400).json({ success: false, message });

export const validateCreateComplaint = (req, res, next) => {
  const { category_id, title, description } = req.body;

  if (!category_id)                      return send400(res, "Please select a complaint category.");
  if (!title?.trim())                    return send400(res, "Complaint title is required.");
  if (title.trim().length < 5)           return send400(res, "Title must be at least 5 characters.");
  if (!description?.trim())             return send400(res, "Complaint description is required.");
  if (description.trim().length < 10)   return send400(res, "Description must be at least 10 characters.");

  next();
};

export const validateUpdateStatus = (req, res, next) => {
  const { status } = req.body;
  const allowed = ["pending", "in_review", "resolved", "rejected"];

  if (!status)                   return send400(res, "Status is required.");
  if (!allowed.includes(status)) return send400(res, `Invalid status. Allowed: ${allowed.join(", ")}`);

  next();
};
