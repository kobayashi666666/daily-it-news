import nodemailer from "nodemailer";

/**
 * Send HTML digest email via Gmail SMTP using an App Password.
 */
export async function sendDigestEmail({ subject, html, text }) {
  const user = (process.env.GMAIL_USER || "").trim();
  const pass = (process.env.GMAIL_APP_PASSWORD || "").replace(/\s+/g, "");
  const to = (process.env.RECIPIENT_EMAIL || user).trim();

  if (!user || !pass) {
    throw new Error("Missing GMAIL_USER or GMAIL_APP_PASSWORD environment variables.");
  }

  const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user,
      pass,
    },
  });

  const info = await transporter.sendMail({
    from: `"Daily IT News" <${user}>`,
    to,
    subject,
    text,
    html,
  });

  return {
    messageId: info.messageId,
    to,
  };
}
