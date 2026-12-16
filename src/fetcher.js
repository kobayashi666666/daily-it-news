import fs from "node:fs";
import path from "node:path";
import Parser from "rss-parser";

const parser = new Parser({
  timeout: 12000,
  headers: {
    "User-Agent": "DailyITNewsDigest/2.0 (+https://github.com/kobayashi666666/daily-it-news)",
    Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
  },
});

/**
 * Strip HTML tags and collapse whitespace for clean RSS snippets.
 */
function cleanText(raw, maxLen = 420) {
  if (!raw) return "";
  const text = String(raw)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > maxLen ? `${text.slice(0, maxLen - 1)}…` : text;
}

/**
 * Normalize URL by removing common tracking parameters for reliable deduplication.
 */
export function normalizeUrl(rawUrl) {
  try {
    const u = new URL(rawUrl.trim());
    const dropParams = [
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_term",
      "utm_content",
      "ref",
      "fbclid",
      "gclid",
    ];
    for (const p of dropParams) {
      u.searchParams.delete(p);
    }
    u.hash = "";
    return u.toString().replace(/\/$/, "");
  } catch {
    return (rawUrl || "").trim();
  }
}

export function loadSeenUrls(seenFilePath, retentionDays = 14) {
  if (!fs.existsSync(seenFilePath)) {
    return {};
  }
  try {
    const data = JSON.parse(fs.readFileSync(seenFilePath, "utf8"));
    const cutoff = Date.now() - retentionDays * 24 * 60 * 60 * 1000;
    const pruned = {};
    for (const [url, ts] of Object.entries(data)) {
      if (typeof ts === "number" && ts >= cutoff) {
        pruned[url] = ts;
      }
    }
    return pruned;
  } catch {
    return {};
  }
}

export function saveSeenUrls(seenFilePath, seenMap, newUrls) {
  const dir = path.dirname(seenFilePath);
  fs.mkdirSync(dir, { recursive: true });
  const now = Date.now();
  const updated = { ...seenMap };
  for (const url of newUrls) {
    updated[normalizeUrl(url)] = now;
  }
  fs.writeFileSync(seenFilePath, JSON.stringify(updated, null, 2) + "\n", "utf8");
}

/**
 * Run async tasks with bounded concurrency to avoid rate-limiting or socket spikes.
 */
async function mapWithConcurrency(list, concurrency, worker) {
  const results = new Array(list.length);
  let cursor = 0;

  async function runWorker() {
    while (cursor < list.length) {
      const idx = cursor++;
      results[idx] = await worker(list[idx], idx);
    }
  }

  const runners = Array.from({ length: Math.min(concurrency, list.length) }, () => runWorker());
  await Promise.all(runners);
  return results;
}

async function fetchSingleFeed(feedConfig, cutoffMs, maxItems) {
  try {
    const parsed = await parser.parseURL(feedConfig.url);
    const items = [];
    for (const entry of parsed.items || []) {
      const link = (entry.link || entry.guid || "").trim();
      const title = cleanText(entry.title, 200);
      if (!link || !link.startsWith("http") || !title) continue;

      const rawDate = entry.isoDate || entry.pubDate || entry.published || entry.updated;
      const pubTime = rawDate ? Date.parse(rawDate) : NaN;
      if (!Number.isNaN(pubTime) && pubTime < cutoffMs) {
        continue;
      }

      const snippet = cleanText(
        entry.contentSnippet || entry.summary || entry.content || entry.description || "",
        420
      );

      items.push({
        title,
        url: link,
        normalizedUrl: normalizeUrl(link),
        source: feedConfig.name,
        category: feedConfig.category,
        region: feedConfig.region || "Global",
        publishedAt: !Number.isNaN(pubTime) ? new Date(pubTime).toISOString() : new Date().toISOString(),
        publishedMs: !Number.isNaN(pubTime) ? pubTime : Date.now(),
        snippet,
      });

      if (items.length >= maxItems) break;
    }
    return { feed: feedConfig.name, ok: true, items };
  } catch (err) {
    return { feed: feedConfig.name, ok: false, error: err.message, items: [] };
  }
}

/**
 * Fetch all configured RSS feeds with bounded concurrency and URL deduplication.
 */
export async function fetchAllFeeds(config, seenMap = {}) {
  const lookbackHours = config.settings?.lookback_hours ?? 36;
  const maxPerFeed = config.settings?.max_items_per_feed ?? 6;
  const concurrency = config.settings?.fetch_concurrency ?? 8;
  const cutoffMs = Date.now() - lookbackHours * 60 * 60 * 1000;

  const results = await mapWithConcurrency(config.feeds, concurrency, (feed) =>
    fetchSingleFeed(feed, cutoffMs, maxPerFeed)
  );

  const stats = {
    totalFeeds: config.feeds.length,
    succeededFeeds: 0,
    failedFeeds: [],
  };

  const deduped = [];
  const localSeen = new Set(Object.keys(seenMap));

  for (const res of results) {
    if (res.ok) {
      stats.succeededFeeds += 1;
      for (const item of res.items) {
        if (!localSeen.has(item.normalizedUrl)) {
          localSeen.add(item.normalizedUrl);
          deduped.push(item);
        }
      }
    } else {
      stats.failedFeeds.push({ name: res.feed, error: res.error });
    }
  }

  deduped.sort((a, b) => b.publishedMs - a.publishedMs);
  const numbered = deduped.map((item, idx) => ({
    id: `item_${idx + 1}`,
    ...item,
  }));

  return { items: numbered, stats };
}
