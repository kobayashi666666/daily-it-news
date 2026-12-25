import fs from "node:fs";
import path from "node:path";

/**
 * Maintain incremental full-history search index in docs/search-index.json (up to retentionDays).
 */
export function updateSearchIndex(docsDir, dateSlug, items, retentionDays = 180, nowMs = Date.now()) {
  const indexPath = path.join(docsDir, "search-index.json");
  let existing = [];
  if (fs.existsSync(indexPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(indexPath, "utf8"));
      if (Array.isArray(parsed)) existing = parsed;
    } catch {
      existing = [];
    }
  }

  const cutoffDate = new Date(nowMs - retentionDays * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  const kept = existing.filter(
    (entry) => entry.date && entry.date !== dateSlug && entry.date >= cutoffDate
  );
  const fresh = items.map((item) => ({
    date: dateSlug,
    category: item.category,
    source: item.source,
    region: item.region,
    title: item.title,
    originalTitle: item.originalTitle || "",
    summary: (item.summary || "").slice(0, 260),
    url: item.url,
    watchlist: item.watchlistMatches || [],
  }));

  const merged = [...fresh, ...kept].sort((a, b) => (a.date < b.date ? 1 : -1));
  fs.writeFileSync(indexPath, JSON.stringify(merged, null, 2) + "\n", "utf8");
  return merged;
}

/**
 * Load past N days of archived items from docs/search-index.json for Weekly Recap.
 */
export function loadRecentSearchItems(docsDir, days = 7, nowMs = Date.now()) {
  const indexPath = path.join(docsDir, "search-index.json");
  if (!fs.existsSync(indexPath)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(indexPath, "utf8"));
    if (!Array.isArray(parsed)) return [];
    const cutoffDate = new Date(nowMs - days * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    return parsed.filter((item) => item.date && item.date >= cutoffDate);
  } catch {
    return [];
  }
}

/**
 * Maintain structured archive metadata in docs/archive.json alongside HTML files.
 */
export function updateArchiveMetadata(docsDir, currentEntry) {
  const metaPath = path.join(docsDir, "archive.json");
  let existing = [];
  if (fs.existsSync(metaPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(metaPath, "utf8"));
      if (Array.isArray(parsed)) existing = parsed;
    } catch {
      existing = [];
    }
  }

  const htmlEntries = fs
    .readdirSync(docsDir)
    .map((f) => {
      const dm = f.match(/^(\d{4}-\d{2}-\d{2})\.html$/);
      if (dm) return { id: dm[1], date: dm[1], file: f, type: "daily" };
      const wm = f.match(/^(weekly-\d{4}-W\d{2})\.html$/);
      if (wm) return { id: wm[1], date: wm[1].replace("weekly-", ""), file: f, type: "weekly" };
      return null;
    })
    .filter(Boolean);

  const byKey = new Map(
    existing.map((e) => {
      const type = e.type || "daily";
      const file = e.file || `${e.date}.html`;
      return [`${type}:${e.date}`, { ...e, type, file }];
    })
  );

  for (const h of htmlEntries) {
    const key = `${h.type}:${h.date}`;
    if (!byKey.has(key)) {
      byKey.set(key, {
        date: h.date,
        file: h.file,
        type: h.type,
        count: null,
        lang: null,
        intro: "",
      });
    }
  }

  const curType = currentEntry.type || "daily";
  const curFile = currentEntry.file || `${currentEntry.date}.html`;
  byKey.set(`${curType}:${currentEntry.date}`, { ...currentEntry, type: curType, file: curFile });

  const sorted = Array.from(byKey.values()).sort((a, b) => (a.date < b.date ? 1 : -1));
  fs.writeFileSync(metaPath, JSON.stringify(sorted, null, 2) + "\n", "utf8");
  return sorted;
}

/**
 * Compute weekly category breakdown and trending watchlist keyword counts for visualization.
 */
export function computeWeeklyAnalytics(recentItems = [], categories = [], locale = null) {
  const total = recentItems.length;
  const catCounts = new Map();
  const kwCounts = new Map();

  for (const item of recentItems) {
    const cat = item.category || "bigtech";
    catCounts.set(cat, (catCounts.get(cat) || 0) + 1);
    for (const kw of item.watchlist || []) {
      kwCounts.set(kw, (kwCounts.get(kw) || 0) + 1);
    }
  }

  const categoryBreakdown = (categories.length
    ? categories
    : Array.from(catCounts.keys()).map((id) => ({ id, accent: "#b55233" }))
  )
    .map((cat) => {
      const count = catCounts.get(cat.id) || 0;
      const locCat = locale?.categories?.[cat.id];
      return {
        id: cat.id,
        label: locCat?.short || cat.short_ja || cat.id,
        accent: cat.accent || "#b55233",
        count,
        pct: total > 0 ? Math.round((count / total) * 100) : 0,
      };
    })
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count);

  const topKeywords = Array.from(kwCounts.entries())
    .map(([keyword, count]) => ({ keyword, count }))
    .sort((a, b) => b.count - a.count || a.keyword.localeCompare(b.keyword))
    .slice(0, 8);

  return { totalItems: total, categoryBreakdown, topKeywords };
}

/**
 * Write public feed health & contribution snapshot to docs/status.json for archive observability panel.
 */
export function writeStatusSnapshot(docsDir, { dateInfo, feedHealthState, configFeeds = [] }) {
  if (!feedHealthState || typeof feedHealthState !== "object") return null;
  const feedMetaByName = new Map(configFeeds.map((f) => [f.name, f]));

  const feeds = Object.entries(feedHealthState).map(([name, st]) => {
    const meta = feedMetaByName.get(name) || {};
    const totalRuns = st.totalRuns || 1;
    const totalSuccesses = st.totalSuccesses ?? (st.consecutiveFailures > 0 ? 0 : 1);
    const uptimePct = Math.round((totalSuccesses / Math.max(1, totalRuns)) * 100);
    return {
      name,
      category: meta.category || "other",
      region: meta.region || "Global",
      healthy: (st.consecutiveFailures || 0) === 0,
      consecutiveFailures: st.consecutiveFailures || 0,
      uptimePct,
      lastFetchedCount: st.lastFetchedCount ?? 0,
      lastDurationMs: st.lastDurationMs ?? null,
      lastCheckedAt: st.lastCheckedAt || null,
      lastError: st.lastError || null,
    };
  });

  feeds.sort((a, b) => {
    if (a.healthy !== b.healthy) return a.healthy ? 1 : -1;
    return b.lastFetchedCount - a.lastFetchedCount || a.name.localeCompare(b.name);
  });

  const snapshot = {
    updatedAt: new Date().toISOString(),
    dateSlug: dateInfo?.dateSlug || "",
    totalFeeds: feeds.length,
    healthyFeeds: feeds.filter((f) => f.healthy).length,
    failingFeeds: feeds.filter((f) => !f.healthy).length,
    feeds,
  };

  const statusPath = path.join(docsDir, "status.json");
  fs.writeFileSync(statusPath, JSON.stringify(snapshot, null, 2) + "\n", "utf8");
  return snapshot;
}
