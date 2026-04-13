import { verifyAccessToken } from "../utils/generateToken.js";

export const authenticate = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Access token missing or malformed.",
      });
    }

    const token = authHeader.split(" ")[1];
    req.user    = verifyAccessToken(token);
    next();
  } catch (err) {
    const isExpired = err.name === "TokenExpiredError";
    return res.status(401).json({
      success: false,
      message: isExpired
        ? "Access token expired. Please refresh your token."
        : "Invalid access token.",
    });
  }
};
