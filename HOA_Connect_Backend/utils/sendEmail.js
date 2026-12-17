const nodemailer = require("nodemailer");

const sendEmail = async (to, subject, html, attachments = []) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS || !to) {
    console.warn("⚠️ Email skipped (missing credentials or recipient).");
    return;
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to,
    subject,
    html,
    ...(attachments.length > 0 ? { attachments } : {}),
  });
};

module.exports = sendEmail;
