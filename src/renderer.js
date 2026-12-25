import fs from "node:fs";
import path from "node:path";
import { groupByCategory } from "./render/utils.js";
import {
  updateSearchIndex,
  loadRecentSearchItems,
  updateArchiveMetadata,
  computeWeeklyAnalytics,
  writeStatusSnapshot,
} from "./render/storage.js";
import { renderDailyWebHtml } from "./render/daily-web.js";
import { renderArchiveHtml } from "./render/archive-web.js";
import { renderEmailHtml, renderPlainText, renderRssFeedXml } from "./render/email.js";
import { writeStaticAssets } from "./render/assets.js";
import {
  renderWeeklyWebHtml,
  renderWeeklyEmailHtml,
  renderWeeklyEmailText,
} from "./render/weekly-web.js";

export { updateSearchIndex, loadRecentSearchItems, computeWeeklyAnalytics };

export function renderAllOutputs({
  docsDir,
  dateInfo,
  config,
  digest,
  fetchStats,
  locale,
  siteBaseUrl,
  healthAlerts = [],
  feedHealthState = null,
}) {
  fs.mkdirSync(docsDir, { recursive: true });
  writeStaticAssets(docsDir);

  const grouped = groupByCategory(digest.items, config.categories, locale);

  const dailyFileName = `${dateInfo.dateSlug}.html`;
  const dailyFilePath = path.join(docsDir, dailyFileName);
  const indexFilePath = path.join(docsDir, "index.html");
  const archiveFilePath = path.join(docsDir, "archive.html");
  const rssFilePath = path.join(docsDir, "feed.xml");

  const dailyHtml = renderDailyWebHtml({
    dateInfo,
    digest,
    grouped,
    fetchStats,
    locale,
  });

  fs.writeFileSync(dailyFilePath, dailyHtml, "utf8");
  fs.writeFileSync(indexFilePath, dailyHtml, "utf8");

  const rssXml = renderRssFeedXml({ dateInfo, digest, locale, siteBaseUrl });
  fs.writeFileSync(rssFilePath, rssXml, "utf8");

  const retentionDays = config.settings?.search_index_retention_days ?? 180;
  updateSearchIndex(docsDir, dateInfo.dateSlug, digest.items, retentionDays);

  if (feedHealthState) {
    writeStatusSnapshot(docsDir, {
      dateInfo,
      feedHealthState,
      configFeeds: config.feeds || [],
    });
  }

  const archiveEntries = updateArchiveMetadata(docsDir, {
    date: dateInfo.dateSlug,
    file: dailyFileName,
    type: "daily",
    count: digest.items.length,
    lang: locale.code,
    intro: digest.editorialIntro,
  });
  const archiveHtml = renderArchiveHtml(archiveEntries, dateInfo.dateSlug, locale);
  fs.writeFileSync(archiveFilePath, archiveHtml, "utf8");

  const dailyWebUrl = siteBaseUrl ? `${siteBaseUrl}/${dailyFileName}` : "";
  const archiveWebUrl = siteBaseUrl ? `${siteBaseUrl}/archive.html` : "";

  const emailHtml = renderEmailHtml({
    dateInfo,
    digest,
    grouped,
    locale,
    dailyWebUrl,
    archiveWebUrl,
    healthAlerts,
  });
  const emailText = renderPlainText({
    dateInfo,
    digest,
    grouped,
    locale,
    dailyWebUrl,
  });

  return {
    dailyFilePath,
    indexFilePath,
    archiveFilePath,
    rssFilePath,
    dailyWebUrl,
    emailHtml,
    emailText,
  };
}

/**
 * Render Weekly Trend Recap HTML page (docs/weekly-YYYY-Www.html), update archive, and build Gmail HTML.
 */
export function renderWeeklyOutputs({
  docsDir,
  weekSlug,
  dateInfo,
  weekly,
  locale,
  siteBaseUrl,
  analytics = null,
}) {
  fs.mkdirSync(docsDir, { recursive: true });
  writeStaticAssets(docsDir);
  const weeklyFileName = `weekly-${weekSlug}.html`;
  const weeklyFilePath = path.join(docsDir, weeklyFileName);

  const weeklyWebHtml = renderWeeklyWebHtml({ weekSlug, weekly, locale, analytics });
  fs.writeFileSync(weeklyFilePath, weeklyWebHtml, "utf8");

  const archiveEntries = updateArchiveMetadata(docsDir, {
    date: weekSlug,
    file: weeklyFileName,
    type: "weekly",
    count: (weekly.topPicks || []).length,
    lang: locale.code,
    intro: weekly.weeklyIntro,
  });
  const latestDaily = archiveEntries.find((e) => e.type === "daily")?.date || dateInfo.dateSlug;
  fs.writeFileSync(
    path.join(docsDir, "archive.html"),
    renderArchiveHtml(archiveEntries, latestDaily, locale),
    "utf8"
  );

  const weeklyWebUrl = siteBaseUrl ? `${siteBaseUrl}/${weeklyFileName}` : "";
  const emailHtml = renderWeeklyEmailHtml({
    weekSlug,
    weekly,
    locale,
    weeklyWebUrl,
    analytics,
  });
  const emailText = renderWeeklyEmailText({
    weekSlug,
    weekly,
    locale,
    weeklyWebUrl,
  });

  return {
    weeklyFilePath,
    weeklyWebUrl,
    emailHtml,
    emailText,
  };
}
