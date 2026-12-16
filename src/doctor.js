import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import yaml from "js-yaml";
import nodemailer from "nodemailer";
import { resolveLlmProviders } from "./summarizer.js";
import { hasEmailCredentials, resolveSmtpConfig } from "./mailer.js";
import { detectWebhookPlatform } from "./notifier.js";
import { sanitizeHttpUrl } from "./fetcher.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_CONFIG_PATH = path.resolve(__dirname, "..", "config", "feeds.yaml");

/**
 * Run self-diagnostics on feeds.yaml, LLM provider config, SMTP config/handshake, and webhooks.
 */
export async function runDiagnostics({
  configPath = DEFAULT_CONFIG_PATH,
  env = process.env,
  verifySmtpNetwork = true,
} = {}) {
  const checks = [];
  const pass = (name, detail) => checks.push({ name, status: "ok", detail });
  const warn = (name, detail) => checks.push({ name, status: "warn", detail });
  const fail = (name, detail) => checks.push({ name, status: "fail", detail });

  // 1. Node.js runtime
  const major = Number(process.versions.node.split(".")[0]);
  if (major >= 20) {
    pass("Node.js", `v${process.versions.node}`);
  } else {
    fail("Node.js", `v${process.versions.node} (requires >= 20)`);
  }

  // 2. feeds.yaml validation
  try {
    const raw = fs.readFileSync(configPath, "utf8");
    const cfg = yaml.load(raw);
    const feeds = Array.isArray(cfg?.feeds) ? cfg.feeds : [];
    const invalidFeeds = feeds.filter((f) => !f?.name || !sanitizeHttpUrl(f?.url) || !f?.category);
    if (!feeds.length) {
      fail("config/feeds.yaml", "No feeds configured.");
    } else if (invalidFeeds.length) {
      fail(
        "config/feeds.yaml",
        `${invalidFeeds.length} invalid feed entries: ${invalidFeeds.map((f) => f?.name || "(unnamed)").join(", ")}`
      );
    } else {
      const quotas = cfg?.settings?.category_quotas || {};
      const quotaSum = Object.values(quotas).reduce((sum, v) => sum + (Number(v) || 0), 0);
      if (quotaSum > 40) {
        warn(
          "config/feeds.yaml",
          `${feeds.length} feeds valid, but category_quotas sum=${quotaSum} (>40 may slow free LLM tiers).`
        );
      } else {
        pass(
          "config/feeds.yaml",
          `${feeds.length} feeds, ${(cfg.watchlist || []).length} watchlist, ${(cfg.mute_keywords || []).length} mute keywords.`
        );
      }
    }
  } catch (err) {
    fail("config/feeds.yaml", `YAML parse error: ${err.message}`);
  }

  // 3. LLM provider check
  const providers = resolveLlmProviders(env);
  if (providers.length) {
    pass(
      "AI Summarizer",
      providers.map((p) => `${p.type}:${p.model}${p.baseUrl ? ` (${p.baseUrl})` : ""}`).join(" -> ")
    );
  } else {
    warn(
      "AI Summarizer",
      "Neither GEMINI_API_KEY nor LLM_API_KEY is set (will run in direct RSS fallback mode)."
    );
  }

  // 4. SMTP configuration & optional live handshake
  if (!hasEmailCredentials(env)) {
    warn("Email (SMTP)", "No SMTP/Gmail credentials configured (will run in Web + RSS only mode).");
  } else {
    try {
      const cfg = resolveSmtpConfig(env);
      if (verifySmtpNetwork) {
        const transporter = nodemailer.createTransport({
          host: cfg.host,
          port: cfg.port,
          secure: cfg.secure,
          connectionTimeout: 10_000,
          greetingTimeout: 10_000,
          auth: { user: cfg.user, pass: cfg.pass },
        });
        try {
          await transporter.verify();
          pass("Email (SMTP)", `Connected & authenticated to ${cfg.host}:${cfg.port} as ${cfg.user} -> ${cfg.to}`);
        } catch (err) {
          fail(
            "Email (SMTP)",
            `Handshake failed for ${cfg.host}:${cfg.port}: ${err.message}. Tip: use an App Password / SMTP Authorization Code, not your login password.`
          );
        } finally {
          transporter.close();
        }
      } else {
        pass("Email (SMTP)", `Config valid: ${cfg.host}:${cfg.port} (secure=${cfg.secure}) -> ${cfg.to}`);
      }
    } catch (err) {
      fail("Email (SMTP)", err.message);
    }
  }

  // 5. Webhooks & Telegram
  const webhookUrls = (env.WEBHOOK_URL || "")
    .split(",")
    .map((u) => u.trim())
    .filter(Boolean);
  const channels = webhookUrls.map((u) => detectWebhookPlatform(u));
  if ((env.TELEGRAM_BOT_TOKEN || "").trim() && (env.TELEGRAM_CHAT_ID || "").trim()) {
    channels.push("telegram");
  }
  if (channels.length) {
    pass("IM Notifiers", `Configured channels: ${channels.join(", ")}`);
  } else {
    pass("IM Notifiers", "None configured (optional).");
  }

  const hasFailures = checks.some((c) => c.status === "fail");
  return { ok: !hasFailures, checks };
}

// Run as CLI only when executed directly
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runDiagnostics().then((res) => {
    console.log("\n=== Daily IT News Configuration Doctor ===\n");
    for (const c of res.checks) {
      const icon = c.status === "ok" ? "[OK]  " : c.status === "warn" ? "[WARN]" : "[FAIL]";
      console.log(`${icon} ${c.name}: ${c.detail}`);
    }
    console.log("");
    process.exit(res.ok ? 0 : 1);
  });
}
