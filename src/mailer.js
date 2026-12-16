import nodemailer from "nodemailer";

const SMTP_TIMEOUT_MS = 15_000;
const MAX_ATTEMPTS = 2;

const SMTP_PRESETS = {
  "gmail.com": { host: "smtp.gmail.com", port: 465, secure: true },
  "googlemail.com": { host: "smtp.gmail.com", port: 465, secure: true },
  "qq.com": { host: "smtp.qq.com", port: 465, secure: true },
  "foxmail.com": { host: "smtp.qq.com", port: 465, secure: true },
  "163.com": { host: "smtp.163.com", port: 465, secure: true },
  "126.com": { host: "smtp.126.com", port: 465, secure: true },
  "yeah.net": { host: "smtp.yeah.net", port: 465, secure: true },
  "outlook.com": { host: "smtp-mail.outlook.com", port: 587, secure: false },
  "hotmail.com": { host: "smtp-mail.outlook.com", port: 587, secure: false },
  "live.com": { host: "smtp-mail.outlook.com", port: 587, secure: false },
  "msn.com": { host: "smtp-mail.outlook.com", port: 587, secure: false },
  "icloud.com": { host: "smtp.mail.me.com", port: 587, secure: false },
  "me.com": { host: "smtp.mail.me.com", port: 587, secure: false },
  "mac.com": { host: "smtp.mail.me.com", port: 587, secure: false },
  "yahoo.com": { host: "smtp.mail.yahoo.com", port: 465, secure: true },
  "yahoo.co.jp": { host: "smtp.mail.yahoo.co.jp", port: 465, secure: true },
  "fastmail.com": { host: "smtp.fastmail.com", port: 465, secure: true },
  "fastmail.fm": { host: "smtp.fastmail.com", port: 465, secure: true },
  "zoho.com": { host: "smtp.zoho.com", port: 465, secure: true },
  "zoho.com.cn": { host: "smtp.zoho.com.cn", port: 465, secure: true },
  "aliyun.com": { host: "smtp.qiye.aliyun.com", port: 465, secure: true },
};

/**
 * Check whether any SMTP or legacy Gmail credentials are present.
 */
export function hasEmailCredentials(env = process.env) {
  return Boolean(
    (env.SMTP_USER || "").trim() ||
      (env.SMTP_PASS || "").trim() ||
      (env.GMAIL_USER || "").trim() ||
      (env.GMAIL_APP_PASSWORD || "").trim()
  );
}

/**
 * Resolve universal SMTP settings with automatic provider detection by email domain,
 * while remaining 100% backward-compatible with legacy GMAIL_USER / GMAIL_APP_PASSWORD.
 */
export function resolveSmtpConfig(env = process.env) {
  const smtpUser = (env.SMTP_USER || "").trim();
  const smtpPass = (env.SMTP_PASS || "").trim();
  const gmailUser = (env.GMAIL_USER || "").trim();
  const gmailPass = (env.GMAIL_APP_PASSWORD || "").replace(/\s+/g, "");

  const user = smtpUser || gmailUser;
  const pass = smtpPass || gmailPass;
  const to = (env.RECIPIENT_EMAIL || user).trim();

  if (!user || !pass) {
    throw new Error(
      "Missing email credentials. Set SMTP_USER & SMTP_PASS (or legacy GMAIL_USER & GMAIL_APP_PASSWORD)."
    );
  }

  const domain = user.includes("@") ? user.split("@").pop().toLowerCase() : "";
  const preset = SMTP_PRESETS[domain] || null;
  const explicitHost = (env.SMTP_HOST || "").trim();
  const host = explicitHost || preset?.host || (gmailUser && !smtpUser ? "smtp.gmail.com" : "");

  if (!host) {
    throw new Error(
      `Unable to auto-detect SMTP host for "${user}". Please set SMTP_HOST (and optionally SMTP_PORT / SMTP_SECURE).`
    );
  }

  const parsedPort = Number(env.SMTP_PORT);
  const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : preset?.port ?? 465;

  let secure;
  const rawSecure = (env.SMTP_SECURE || "").trim().toLowerCase();
  if (rawSecure === "true" || rawSecure === "1") {
    secure = true;
  } else if (rawSecure === "false" || rawSecure === "0") {
    secure = false;
  } else if (!explicitHost && preset && !env.SMTP_PORT) {
    secure = preset.secure;
  } else {
    secure = port === 465;
  }

  const from = (env.SMTP_FROM || "").trim() || `"Daily IT News" <${user}>`;
  // Google App Passwords are often pasted with spaces ("xxxx xxxx xxxx xxxx"); strip them for Gmail SMTP
  const normalizedPass = host === "smtp.gmail.com" ? pass.replace(/\s+/g, "") : pass;

  return { host, port, secure, user, pass: normalizedPass, from, to };
}

/**
 * Send HTML digest email via any standard SMTP server (Gmail, QQ, 163, Outlook, iCloud, Resend, SES, etc.),
 * with connection timeouts, retry on transient failure, and clean socket teardown.
 */
export async function sendDigestEmail({ subject, html, text }) {
  const cfg = resolveSmtpConfig(process.env);

  let lastErr;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const transporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      connectionTimeout: SMTP_TIMEOUT_MS,
      greetingTimeout: SMTP_TIMEOUT_MS,
      socketTimeout: SMTP_TIMEOUT_MS,
      auth: {
        user: cfg.user,
        pass: cfg.pass,
      },
    });

    try {
      const info = await transporter.sendMail({
        from: cfg.from,
        to: cfg.to,
        subject,
        text,
        html,
      });

      return {
        messageId: info.messageId,
        to: cfg.to,
        host: cfg.host,
      };
    } catch (err) {
      lastErr = err;
      console.warn(
        `[mailer] Attempt ${attempt}/${MAX_ATTEMPTS} via ${cfg.host}:${cfg.port} failed: ${err.message}`
      );
      if (attempt < MAX_ATTEMPTS) {
        await new Promise((r) => setTimeout(r, 2000 * attempt));
      }
    } finally {
      transporter.close();
    }
  }

  throw lastErr;
}
