import nodemailer from "nodemailer";
import "dotenv/config";

const transporter = nodemailer.createTransport({
  host:   process.env.MAIL_HOST,
  port:   parseInt(process.env.MAIL_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS,
  },
});

const buildHtml = (subject, message, otp) => `
  <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:28px;
              border:1px solid #e2e8f0;border-radius:12px;">
    <h2 style="color:#4f46e5;margin-bottom:8px;">${subject}</h2>
    <p style="font-size:15px;color:#374151;margin-bottom:24px;">${message}</p>
    <div style="background:#eef2ff;padding:20px;border-radius:8px;text-align:center;margin-bottom:24px;">
      <span style="font-size:36px;font-weight:700;letter-spacing:10px;color:#4f46e5;">${otp}</span>
    </div>
    <p style="font-size:13px;color:#9ca3af;">
      If you did not request this, please ignore this email.
    </p>
  </div>
`;

export const sendOtpEmail = async (to, otp, purpose = "verification") => {
  const isForgot   = purpose === "forgot_password";
  const expiryMins = parseInt(process.env.OTP_EXPIRY_MINUTES) || 5;
  const subject    = isForgot ? "Password Reset OTP" : "Email Verification OTP";
  const message    = isForgot
    ? `Use the OTP below to reset your password. It expires in ${expiryMins} minutes.`
    : `Use the OTP below to verify your email. It expires in ${expiryMins} minutes.`;

  await transporter.sendMail({
    from:    `"Complaint Portal" <${process.env.MAIL_USER}>`,
    to,
    subject,
    html:    buildHtml(subject, message, otp),
  });
};
