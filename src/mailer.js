import nodemailer from "nodemailer";

const SMTP_TIMEOUT_MS = 15_000;
const MAX_ATTEMPTS = 2;

/**
 * Send HTML digest email via Gmail SMTP using an App Password,
 * with connection timeouts, retry on transient failure, and clean socket teardown.
 */
export async function sendDigestEmail({ subject, html, text }) {
  const user = (process.env.GMAIL_USER || "").trim();
  const pass = (process.env.GMAIL_APP_PASSWORD || "").replace(/\s+/g, "");
  const to = (process.env.RECIPIENT_EMAIL || user).trim();

  if (!user || !pass) {
    throw new Error("Missing GMAIL_USER or GMAIL_APP_PASSWORD environment variables.");
  }

  let lastErr;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      connectionTimeout: SMTP_TIMEOUT_MS,
      greetingTimeout: SMTP_TIMEOUT_MS,
      socketTimeout: SMTP_TIMEOUT_MS,
      auth: {
        user,
        pass,
      },
    });

    try {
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
    } catch (err) {
      lastErr = err;
      console.warn(`[mailer] Attempt ${attempt}/${MAX_ATTEMPTS} failed: ${err.message}`);
      if (attempt < MAX_ATTEMPTS) {
        await new Promise((r) => setTimeout(r, 2000 * attempt));
      }
    } finally {
      transporter.close();
    }
  }

  throw lastErr;
}
