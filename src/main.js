import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import yaml from "js-yaml";
import { resolveLocale, formatDateInfo } from "./i18n.js";
import { fetchAllFeeds, loadSeenUrls, saveSeenUrls } from "./fetcher.js";
import { fetchGitHubTrending, fetchGitHubTopicRadar } from "./trending.js";
import { updateFeedHealth, hasAlreadyDelivered, recordDelivery } from "./health.js";
import { summarizeWithGemini, summarizeWeeklyWithGemini } from "./summarizer.js";
import {
  renderAllOutputs,
  renderWeeklyOutputs,
  loadRecentSearchItems,
  computeWeeklyAnalytics,
} from "./renderer.js";
import { writePwaAssets } from "./pwa.js";
import { sendDigestEmail, hasEmailCredentials } from "./mailer.js";
import { sendWebhookNotifications } from "./notifier.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

function parseCliArgs(argv) {
  const isDryRun = argv.includes("--dry-run");
  const isWeekly = argv.includes("--weekly");
  const skipEmail = argv.includes("--no-email") || isDryRun;
  const langArg = argv.find((a) => a.startsWith("--lang="))?.split("=")[1];
  const lookbackArg = argv.find((a) => a.startsWith("--lookback="))?.split("=")[1];
  return { isDryRun, isWeekly, skipEmail, langArg, lookbackArg };
}

function getIsoWeekSlug(dateSlugOrDate = new Date()) {
  let d;
  if (typeof dateSlugOrDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateSlugOrDate)) {
    const [y, m, day] = dateSlugOrDate.split("-").map(Number);
    d = new Date(Date.UTC(y, m - 1, day));
  } else {
    const src = dateSlugOrDate instanceof Date ? dateSlugOrDate : new Date();
    d = new Date(Date.UTC(src.getFullYear(), src.getMonth(), src.getDate()));
  }
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

async function runWeekly({ config, locale, dateInfo, docsDir, siteBaseUrl, isDryRun, skipEmail }) {
  const weekSlug = getIsoWeekSlug(dateInfo?.dateSlug);
  const deliveryStatePath = path.join(ROOT_DIR, "data", "delivery_state.json");
  const deliveryKey = `weekly:${weekSlug}`;
  const isScheduled =
    process.env.GITHUB_EVENT_NAME === "schedule" || process.env.RESPECT_IDEMPOTENCY === "true";

  if (isScheduled && !isDryRun && hasAlreadyDelivered(deliveryStatePath, deliveryKey)) {
    console.log(`[weekly] Already delivered ${deliveryKey}. Skipping duplicate.`);
    return;
  }

  const recentItems = loadRecentSearchItems(docsDir, 7);
  console.log(`[weekly] Loaded ${recentItems.length} archived items from past 7 days (${weekSlug}).`);

  if (!recentItems.length) {
    console.log("[weekly] No archived items available yet for weekly recap. Skipping.");
    return;
  }

  const weekly = await summarizeWeeklyWithGemini(recentItems, locale);
  const analytics = computeWeeklyAnalytics(recentItems, config.categories || [], locale);
  console.log(
    `[weekly] Mode=${weekly.mode}, trends=${weekly.trends.length}, topPicks=${weekly.topPicks.length}, categories=${analytics.categoryBreakdown.length}`
  );

  writePwaAssets(docsDir, locale);
  const rendered = renderWeeklyOutputs({
    docsDir,
    weekSlug,
    dateInfo,
    weekly,
    locale,
    siteBaseUrl,
    analytics,
  });
  console.log(`[weekly] Generated weekly report: ${rendered.weeklyFilePath}`);

  if (isDryRun) {
    fs.writeFileSync(path.join(docsDir, "weekly-email-preview.html"), rendered.emailHtml, "utf8");
  }

  let mailMessageId = null;
  if (!skipEmail && hasEmailCredentials()) {
    const subject = `${locale.ui.weeklyEmailSubjectPrefix} ${weekSlug} ${locale.ui.weeklyEmailSubjectSuffix}`;
    const mailRes = await sendDigestEmail({
      subject,
      html: rendered.emailHtml,
      text: rendered.emailText,
    });
    mailMessageId = mailRes.messageId;
    console.log(`[mailer] Weekly recap sent to ${mailRes.to} via ${mailRes.host} (id=${mailRes.messageId})`);
  } else {
    console.log("[mailer] Skipped sending weekly email (dry-run / --no-email / no SMTP credentials).");
  }

  let webhookSent = false;
  if (!skipEmail) {
    const whResults = await sendWebhookNotifications({
      title: `${locale.ui.weeklyEmailSubjectPrefix} ${weekSlug} ${locale.ui.weeklyHeroTitle}`,
      intro: weekly.weeklyIntro,
      items: weekly.topPicks || [],
      webUrl: rendered.weeklyWebUrl,
      dateLabel: weekSlug,
    });
    if (whResults.length) {
      webhookSent = whResults.some((r) => r.ok);
      console.log(
        `[notifier] Weekly webhooks: ${whResults.map((r) => `${r.channel}=${r.ok ? "ok" : "fail"}`).join(", ")}`
      );
    }
  }

  if (!isDryRun && !skipEmail) {
    recordDelivery(deliveryStatePath, deliveryKey, {
      messageId: mailMessageId,
      webhookSent,
      lang: locale.code,
    });
  }
}

async function runDaily({ config, locale, dateInfo, docsDir, siteBaseUrl, isDryRun, skipEmail }) {
  const deliveryStatePath = path.join(ROOT_DIR, "data", "delivery_state.json");
  const deliveryKey = `daily:${dateInfo.dateSlug}`;
  const isScheduled =
    process.env.GITHUB_EVENT_NAME === "schedule" || process.env.RESPECT_IDEMPOTENCY === "true";

  if (isScheduled && !isDryRun && hasAlreadyDelivered(deliveryStatePath, deliveryKey)) {
    console.log(`[daily] Already delivered ${deliveryKey}. Skipping duplicate.`);
    return;
  }

  const seenPath = path.join(ROOT_DIR, "data", "seen_urls.json");
  const retentionDays = config.settings?.seen_retention_days ?? 14;
  const seenMap = isDryRun ? {} : loadSeenUrls(seenPath, retentionDays);

  // 1. Optional GitHub Trending + MCP/Skills Topic Radar + 26 RSS feeds
  let trendingItems = [];
  if (config.settings?.enable_github_trending !== false) {
    const trendingLimit = config.settings?.github_trending_limit ?? 12;
    const trendingRes = await fetchGitHubTrending(trendingLimit);
    trendingItems.push(...trendingRes.items);
    console.log(`[trending] GitHub Trending OK=${trendingRes.ok}, repos=${trendingRes.items.length}`);
  }
  if (config.settings?.enable_github_topic_radar !== false && config.settings?.github_topic_radar?.length) {
    const radarRes = await fetchGitHubTopicRadar(config.settings.github_topic_radar);
    trendingItems.push(...radarRes.items);
    console.log(`[trending] GitHub MCP/Skills Radar repos=${radarRes.items.length}`);
  }

  const { items: candidates, stats } = await fetchAllFeeds(config, seenMap, trendingItems);
  console.log(
    `[fetcher] Feeds OK: ${stats.succeededFeeds}/${stats.totalFeeds}, fresh articles: ${candidates.length}, muted: ${stats.mutedCount ?? 0}, enriched: ${stats.enrichedCount ?? 0}`
  );
  if (stats.failedFeeds.length) {
    console.warn(
      `[fetcher] Skipped ${stats.failedFeeds.length} feeds:`,
      stats.failedFeeds.map((f) => `${f.name} (${f.error})`).join("; ")
    );
  }

  // 2. Feed Health Guard (track consecutive failures, uptime, and contribution telemetry)
  const healthPath = path.join(ROOT_DIR, "data", "feed_health.json");
  const alertThreshold = config.settings?.health_alert_threshold_days ?? 3;
  const { state: feedHealthState, alerts: healthAlerts } = updateFeedHealth(
    healthPath,
    config.feeds,
    stats.failedFeeds,
    alertThreshold,
    !isDryRun,
    stats.feedDetails
  );
  if (healthAlerts.length) {
    console.warn(
      `[health] Alerting ${healthAlerts.length} feeds with >=${alertThreshold} consecutive failures:`,
      healthAlerts.map((a) => `${a.name} (${a.consecutiveFailures}d)`).join(", ")
    );
  }

  // 3. Summarize & translate into target locale via Gemini (with safe fallback)
  const digest = await summarizeWithGemini(candidates, config, locale);
  console.log(
    `[summarizer] Mode=${digest.mode}, highlights=${digest.highlights.length}, items=${digest.items.length}`
  );

  // 4. Write PWA assets + Render HTML pages, search-index.json, feed.xml, archive.html, and Gmail HTML
  writePwaAssets(docsDir, locale);
  const rendered = renderAllOutputs({
    docsDir,
    dateInfo,
    config,
    digest,
    fetchStats: stats,
    locale,
    siteBaseUrl,
    healthAlerts,
    feedHealthState,
  });

  console.log(`[renderer] Generated web report: ${rendered.dailyFilePath}`);
  console.log(`[renderer] Updated index, archive, search-index, feed.xml & PWA assets in: ${docsDir}`);

  if (isDryRun) {
    const previewEmailPath = path.join(docsDir, "email-preview.html");
    fs.writeFileSync(previewEmailPath, rendered.emailHtml, "utf8");
    console.log(`[renderer] Saved email preview: ${previewEmailPath}`);
  }

  // 5. Persist seen URLs (only on real runs)
  if (!isDryRun && digest.items.length > 0) {
    saveSeenUrls(
      seenPath,
      seenMap,
      digest.items.map((item) => item.url)
    );
    console.log(`[state] Recorded ${digest.items.length} URLs into data/seen_urls.json`);
  }

  // 6. Send HTML digest email (auto-skips cleanly if no SMTP/Gmail secrets configured)
  let mailMessageId = null;
  if (!skipEmail && hasEmailCredentials()) {
    const subject = `${locale.ui.emailSubjectPrefix} ${dateInfo.dateLabel} ${locale.ui.emailSubjectSuffix}`;
    const mailRes = await sendDigestEmail({
      subject,
      html: rendered.emailHtml,
      text: rendered.emailText,
    });
    mailMessageId = mailRes.messageId;
    console.log(`[mailer] Sent successfully to ${mailRes.to} via ${mailRes.host} (id=${mailRes.messageId})`);
  } else {
    console.log("[mailer] Skipped sending email (dry-run / --no-email / no SMTP credentials).");
  }

  let webhookSent = false;
  if (!skipEmail) {
    const notifyItems =
      digest.highlights?.length > 0
        ? digest.highlights.map((h) => ({ title: h.headline, source: h.source, url: h.url }))
        : digest.items.slice(0, 6);
    const whResults = await sendWebhookNotifications({
      title: `${locale.ui.emailSubjectPrefix} ${dateInfo.dateLabel} ${locale.ui.emailSubjectSuffix}`,
      intro: digest.editorialIntro,
      items: notifyItems,
      webUrl: rendered.dailyWebUrl,
      dateLabel: dateInfo.dateLabel,
    });
    if (whResults.length) {
      webhookSent = whResults.some((r) => r.ok);
      console.log(
        `[notifier] Daily webhooks: ${whResults.map((r) => `${r.channel}=${r.ok ? "ok" : "fail"}`).join(", ")}`
      );
    }
  }

  if (!isDryRun && !skipEmail) {
    recordDelivery(deliveryStatePath, deliveryKey, {
      messageId: mailMessageId,
      webhookSent,
      lang: locale.code,
    });
  }
}

async function run() {
  const tStart = Date.now();
  const { isDryRun, isWeekly, skipEmail, langArg, lookbackArg } = parseCliArgs(process.argv);

  const configPath = path.join(ROOT_DIR, "config", "feeds.yaml");
  const config = yaml.load(fs.readFileSync(configPath, "utf8"));

  const lookbackOverride = Number(lookbackArg || process.env.LOOKBACK_HOURS || "");
  if (Number.isFinite(lookbackOverride) && lookbackOverride > 0) {
    config.settings = { ...(config.settings || {}), lookback_hours: lookbackOverride };
  }

  const rawLang = langArg || process.env.DIGEST_LANGUAGE || config.settings?.language || "ja";
  const timeZone = process.env.DIGEST_TIMEZONE || config.settings?.timezone || "Asia/Tokyo";
  const locale = resolveLocale(rawLang);
  const dateInfo = formatDateInfo(locale, timeZone);
  const docsDir = path.join(ROOT_DIR, "docs");
  const siteBaseUrl = (process.env.SITE_BASE_URL || "").replace(/\/$/, "");

  console.log(
    `[daily-it-news] Starting ${isWeekly ? "WEEKLY" : "DAILY"} run (date=${dateInfo.dateSlug}, lang=${locale.code}, tz=${timeZone}, dryRun=${isDryRun})...`
  );

  if (isWeekly) {
    await runWeekly({ config, locale, dateInfo, docsDir, siteBaseUrl, isDryRun, skipEmail });
  } else {
    await runDaily({ config, locale, dateInfo, docsDir, siteBaseUrl, isDryRun, skipEmail });
  }

  console.log(`[daily-it-news] Completed in ${((Date.now() - tStart) / 1000).toFixed(1)}s.`);
  process.exit(0);
}

run().catch((err) => {
  console.error("[daily-it-news] Fatal error:", err);
  process.exit(1);
});
