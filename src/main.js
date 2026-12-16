import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import yaml from "js-yaml";
import { resolveLocale, formatDateInfo } from "./i18n.js";
import { fetchAllFeeds, loadSeenUrls, saveSeenUrls } from "./fetcher.js";
import { summarizeWithGemini } from "./summarizer.js";
import { renderAllOutputs } from "./renderer.js";
import { sendDigestEmail } from "./mailer.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

function parseCliArgs(argv) {
  const isDryRun = argv.includes("--dry-run");
  const skipEmail = argv.includes("--no-email") || isDryRun;
  const langArg = argv.find((a) => a.startsWith("--lang="))?.split("=")[1];
  return { isDryRun, skipEmail, langArg };
}

async function run() {
  const tStart = Date.now();
  const { isDryRun, skipEmail, langArg } = parseCliArgs(process.argv);

  const configPath = path.join(ROOT_DIR, "config", "feeds.yaml");
  const config = yaml.load(fs.readFileSync(configPath, "utf8"));

  const rawLang = langArg || process.env.DIGEST_LANGUAGE || config.settings?.language || "ja";
  const timeZone = process.env.DIGEST_TIMEZONE || config.settings?.timezone || "Asia/Tokyo";
  const locale = resolveLocale(rawLang);
  const dateInfo = formatDateInfo(locale, timeZone);

  console.log(
    `[daily-it-news] Starting run (date=${dateInfo.dateSlug}, lang=${locale.code}, tz=${timeZone}, dryRun=${isDryRun})...`
  );

  const seenPath = path.join(ROOT_DIR, "data", "seen_urls.json");
  const retentionDays = config.settings?.seen_retention_days ?? 14;
  const seenMap = isDryRun ? {} : loadSeenUrls(seenPath, retentionDays);

  // 1. Fetch real RSS feeds with bounded concurrency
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

  // 2. Summarize & translate into target locale via Gemini (with safe fallback)
  const digest = await summarizeWithGemini(candidates, config, locale);
  console.log(
    `[summarizer] Mode=${digest.mode}, highlights=${digest.highlights.length}, items=${digest.items.length}`
  );

  // 3. Render HTML pages (web report, archive, index) and Gmail HTML
  const docsDir = path.join(ROOT_DIR, "docs");
  const siteBaseUrl = (process.env.SITE_BASE_URL || "").replace(/\/$/, "");

  const rendered = renderAllOutputs({
    docsDir,
    dateInfo,
    config,
    digest,
    fetchStats: stats,
    locale,
    siteBaseUrl,
  });

  console.log(`[renderer] Generated web report: ${rendered.dailyFilePath}`);
  console.log(`[renderer] Updated index & archive in: ${docsDir}`);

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
    const subject = `${locale.ui.emailSubjectPrefix} ${dateInfo.dateLabel} ${locale.ui.emailSubjectSuffix}`;
    const mailRes = await sendDigestEmail({
      subject,
      html: rendered.emailHtml,
      text: rendered.emailText,
    });
    console.log(`[mailer] Sent successfully to ${mailRes.to} (id=${mailRes.messageId})`);
  } else {
    console.log("[mailer] Skipped sending email (dry-run / --no-email mode).");
  }

  console.log(`[daily-it-news] Completed in ${((Date.now() - tStart) / 1000).toFixed(1)}s.`);
  process.exit(0);
}

run().catch((err) => {
  console.error("[daily-it-news] Fatal error:", err);
  process.exit(1);
});
