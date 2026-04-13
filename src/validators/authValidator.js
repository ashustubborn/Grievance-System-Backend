const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const otpRegex   = /^\d{6}$/;

const send400 = (res, message) =>
  res.status(400).json({ success: false, message });

export const validateRegister = (req, res, next) => {
  const { name, email, password, role } = req.body;

  if (!name?.trim())           return send400(res, "Name is required.");
  if (!email?.trim())          return send400(res, "Email is required.");
  if (!emailRegex.test(email)) return send400(res, "Invalid email format.");
  if (!password)               return send400(res, "Password is required.");
  if (password.length < 6)     return send400(res, "Password must be at least 6 characters.");
  if (!role)                   return send400(res, "Role is required.");

  const allowed = ["student", "faculty", "admin"];
  if (!allowed.includes(role))
    return send400(res, `Invalid role. Allowed: ${allowed.join(", ")}`);

  next();
};

export const validateLogin = (req, res, next) => {
  const { email, password } = req.body;

  if (!email?.trim())          return send400(res, "Email is required.");
  if (!emailRegex.test(email)) return send400(res, "Invalid email format.");
  if (!password)               return send400(res, "Password is required.");

  next();
};

export const validateOtp = (req, res, next) => {
  const { email, otp } = req.body;

  if (!email?.trim())          return send400(res, "Email is required.");
  if (!emailRegex.test(email)) return send400(res, "Invalid email format.");
  if (!otp?.trim())            return send400(res, "OTP is required.");
  if (!otpRegex.test(otp))     return send400(res, "OTP must be a 6-digit number.");

  next();
};

export const validateEmail = (req, res, next) => {
  const { email } = req.body;

  if (!email?.trim())          return send400(res, "Email is required.");
  if (!emailRegex.test(email)) return send400(res, "Invalid email format.");

  next();
};

export const validateResetPassword = (req, res, next) => {
  const { email, otp, newPassword } = req.body;

  if (!email?.trim())          return send400(res, "Email is required.");
  if (!emailRegex.test(email)) return send400(res, "Invalid email format.");
  if (!otp?.trim())            return send400(res, "OTP is required.");
  if (!otpRegex.test(otp))     return send400(res, "OTP must be a 6-digit number.");
  if (!newPassword)            return send400(res, "New password is required.");
  if (newPassword.length < 6)  return send400(res, "Password must be at least 6 characters.");

  next();
};
