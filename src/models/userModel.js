import db from "../config/db.js";

export const findUserByEmail = async (email) => {
  const [rows] = await db.execute(
    "SELECT * FROM users WHERE email = ?", [email]
  );
  return rows[0] ?? null;
};

export const findUserById = async (id) => {
  const [rows] = await db.execute(
    "SELECT * FROM users WHERE id = ?", [id]
  );
  return rows[0] ?? null;
};

export const findUserByRefreshToken = async (token) => {
  const [rows] = await db.execute(
    "SELECT * FROM users WHERE refresh_token = ?", [token]
  );
  return rows[0] ?? null;
};

export const createUser = async ({ name, email, password_hash, role, mobile }) => {
  const [result] = await db.execute(
    "INSERT INTO users (name, email, password_hash, role, mobile) VALUES (?, ?, ?, ?, ?)",
    [name, email, password_hash, role, mobile ?? null]
  );
  return result.insertId;
};

export const saveOtp = async (email, otp, otp_expires_at) => {
  await db.execute(
    "UPDATE users SET otp = ?, otp_expires_at = ? WHERE email = ?",
    [otp, otp_expires_at, email]
  );
};

export const clearOtp = async (email) => {
  await db.execute(
    "UPDATE users SET otp = NULL, otp_expires_at = NULL WHERE email = ?",
    [email]
  );
};

export const markUserVerified = async (email) => {
  await db.execute(
    "UPDATE users SET is_verified = TRUE WHERE email = ?", [email]
  );
};

export const saveRefreshToken = async (userId, token) => {
  await db.execute(
    "UPDATE users SET refresh_token = ? WHERE id = ?", [token, userId]
  );
};

export const clearRefreshToken = async (userId) => {
  await db.execute(
    "UPDATE users SET refresh_token = NULL WHERE id = ?", [userId]
  );
};

export const updatePassword = async (email, password_hash) => {
  await db.execute(
    "UPDATE users SET password_hash = ? WHERE email = ?", [password_hash, email]
  );
};
