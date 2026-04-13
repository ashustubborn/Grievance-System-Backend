import db from "../config/db.js";

// ── Categories ────────────────────────────────────────────────

export const getAllCategories = async () => {
  const [rows] = await db.execute(`
    SELECT
      cc.*,
      u.name AS admin_name
    FROM complaint_categories cc
    LEFT JOIN users u ON cc.assigned_admin_id = u.id
    ORDER BY cc.name ASC
  `);
  return rows;
};

export const getCategoryById = async (id) => {
  const [rows] = await db.execute(
    "SELECT * FROM complaint_categories WHERE id = ?", [id]
  );
  return rows[0] ?? null;
};

// ── Complaints ────────────────────────────────────────────────

/** Create a new complaint — returns the new complaint id */
export const createComplaint = async ({ student_id, category_id, title, description }) => {
  const [result] = await db.execute(
    `INSERT INTO complaints (student_id, category_id, title, description)
     VALUES (?, ?, ?, ?)`,
    [student_id, category_id, title, description]
  );
  return result.insertId;
};

/** All complaints belonging to a specific student */
export const getComplaintsByStudent = async (student_id) => {
  const [rows] = await db.execute(`
    SELECT
      c.id,
      c.title,
      c.description,
      c.status,
      c.admin_remark,
      c.created_at,
      c.updated_at,
      cc.name        AS category_name,
      cc.description AS category_description,
      u.name         AS reviewed_by_name
    FROM complaints c
    JOIN complaint_categories cc ON c.category_id = cc.id
    LEFT JOIN users u ON c.reviewed_by = u.id
    WHERE c.student_id = ?
    ORDER BY c.created_at DESC
  `, [student_id]);
  return rows;
};

/** Single complaint — full details (ownership / admin check done in controller) */
export const getComplaintById = async (id) => {
  const [rows] = await db.execute(`
    SELECT
      c.*,
      cc.name              AS category_name,
      cc.assigned_admin_id AS category_admin_id,
      s.name               AS student_name,
      s.email              AS student_email,
      u.name               AS reviewed_by_name
    FROM complaints c
    JOIN complaint_categories cc ON c.category_id = cc.id
    JOIN users s ON c.student_id = s.id
    LEFT JOIN users u ON c.reviewed_by = u.id
    WHERE c.id = ?
  `, [id]);
  return rows[0] ?? null;
};

/**
 * Complaints visible to an admin:
 *   - Categories assigned to this admin  (assigned_admin_id = admin_id)
 *   - Categories with no assigned admin  (assigned_admin_id IS NULL)
 * Ordered: pending first, then in_review, resolved, rejected
 */
export const getComplaintsForAdmin = async (admin_id) => {
  const [rows] = await db.execute(`
    SELECT
      c.id,
      c.title,
      c.status,
      c.admin_remark,
      c.created_at,
      c.updated_at,
      cc.name   AS category_name,
      s.name    AS student_name,
      s.email   AS student_email,
      u.name    AS reviewed_by_name
    FROM complaints c
    JOIN complaint_categories cc ON c.category_id = cc.id
    JOIN users s ON c.student_id = s.id
    LEFT JOIN users u ON c.reviewed_by = u.id
    WHERE cc.assigned_admin_id = ?
       OR cc.assigned_admin_id IS NULL
    ORDER BY
      FIELD(c.status, 'pending', 'in_review', 'resolved', 'rejected'),
      c.created_at DESC
  `, [admin_id]);
  return rows;
};

/** Update complaint status + optional remark */
export const updateComplaintStatus = async ({ id, status, admin_remark, reviewed_by }) => {
  await db.execute(`
    UPDATE complaints
    SET
      status       = ?,
      admin_remark = ?,
      reviewed_by  = ?,
      reviewed_at  = NOW(),
      updated_at   = NOW()
    WHERE id = ?
  `, [status, admin_remark ?? null, reviewed_by, id]);
};
