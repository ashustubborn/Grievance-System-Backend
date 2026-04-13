import crypto from "crypto";
import "dotenv/config";

export const generateOtp = () =>
  crypto.randomInt(100000, 999999).toString();

export const getOtpExpiry = () => {
  const minutes = parseInt(process.env.OTP_EXPIRY_MINUTES) || 5;
  const expiry  = new Date();
  expiry.setMinutes(expiry.getMinutes() + minutes);
  return expiry;
};
