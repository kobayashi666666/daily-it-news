import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import yaml from "js-yaml";
import { fetchAllFeeds, loadSeenUrls, saveSeenUrls } from "./fetcher.js";
import { summarizeWithGemini } from "./summarizer.js";
import { renderAllOutputs } from "./renderer.js";
import { sendDigestEmail } from "./mailer.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

function getJstDateInfo(date = new Date()) {
  const jstFormatter = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = Object.fromEntries(
    jstFormatter.formatToParts(date).map((p) => [p.type, p.value])
  );
  const dateSlug = `${parts.year}-${parts.month}-${parts.day}`;
  const dateLabelJa = `${parts.year}年${Number(parts.month)}月${Number(parts.day)}日（${parts.weekday}）`;
  const generatedTimeJa = `${parts.year}/${parts.month}/${parts.day} ${parts.hour}:${parts.minute} JST`;
  return { dateSlug, dateLabelJa, generatedTimeJa };
}

async function run() {
  const isDryRun = process.argv.includes("--dry-run");
  const skipEmail = process.argv.includes("--no-email") || isDryRun;

  console.log(`[daily-it-news] Starting run (dryRun=${isDryRun})...`);

  const configPath = path.join(ROOT_DIR, "config", "feeds.yaml");
  const config = yaml.load(fs.readFileSync(configPath, "utf8"));

  const seenPath = path.join(ROOT_DIR, "data", "seen_urls.json");
  const retentionDays = config.settings?.seen_retention_days ?? 14;
  const seenMap = isDryRun ? {} : loadSeenUrls(seenPath, retentionDays);

  // 1. Fetch real RSS feeds
  const { items: candidates, stats } = await fetchAllFeeds(config, seenMap);
  console.log(
    `[fetcher] Feeds OK: ${stats.succeededFeeds}/${stats.totalFeeds}, fresh articles: ${candidates.length}`
  );
  if (stats.failedFeeds.length) {
    console.warn(
      `[fetcher] Skipped ${stats.failedFeeds.length} feeds:`,
      stats.failedFeeds.map((f) => `${f.name} (${f.error})`).join("; ")
    );
  }

  // 2. Summarize in Japanese via Gemini (with safe fallback)
  const digest = await summarizeWithGemini(candidates, config);
  console.log(
    `[summarizer] Mode=${digest.mode}, highlights=${digest.highlights.length}, items=${digest.items.length}`
  );

  // 3. Render HTML pages (web report, archive, index) and Gmail HTML
  const dateInfo = getJstDateInfo();
  const docsDir = path.join(ROOT_DIR, "docs");
  const siteBaseUrl = (process.env.SITE_BASE_URL || "").replace(/\/$/, "");

  const rendered = renderAllOutputs({
    docsDir,
    dateInfo,
    config,
    digest,
    fetchStats: stats,
    siteBaseUrl,
  });

  console.log(`[renderer] Generated web report: ${rendered.dailyFilePath}`);
  console.log(`[renderer] Updated index & archive in: ${docsDir}`);

  // Save email preview locally during dry-run for easy inspection
  if (isDryRun) {
    const previewEmailPath = path.join(docsDir, "email-preview.html");
    fs.writeFileSync(previewEmailPath, rendered.emailHtml, "utf8");
    console.log(`[renderer] Saved email preview: ${previewEmailPath}`);
  }

  // 4. Persist seen URLs (only on real runs)
  if (!isDryRun && digest.items.length > 0) {
    saveSeenUrls(
      seenPath,
      seenMap,
      digest.items.map((item) => item.url)
    );
    console.log(`[state] Recorded ${digest.items.length} URLs into data/seen_urls.json`);
  }

  // 5. Send Gmail HTML digest
  if (!skipEmail) {
    const subject = `[Daily IT] ${dateInfo.dateLabelJa} グローバルITニュースまとめ`;
    const mailRes = await sendDigestEmail({
      subject,
      html: rendered.emailHtml,
      text: rendered.emailText,
    });
    console.log(`[mailer] Sent successfully to ${mailRes.to} (id=${mailRes.messageId})`);
  } else {
    console.log("[mailer] Skipped sending email (dry-run / --no-email mode).");
  }

  // Exit cleanly without waiting for lingering HTTP keep-alive sockets
  process.exit(0);
}

run().catch((err) => {
  console.error("[daily-it-news] Fatal error:", err);
  process.exit(1);
});
