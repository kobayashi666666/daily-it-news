import fs from "node:fs";
import path from "node:path";
import Parser from "rss-parser";

const FETCH_TIMEOUT_MS = 12_000;
const USER_AGENT =
  "DailyITNewsDigest/2.0 (+https://github.com/kobayashi666666/daily-it-news)";

const parser = new Parser();

/**
 * Strip HTML tags, CDATA, and decode common entities for clean snippets.
 */
export function cleanText(raw, maxLen = 420) {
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
    .replace(/&#x27;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > maxLen ? `${text.slice(0, maxLen - 1)}…` : text;
}

/**
 * Validate and sanitize external URLs: only allow http: and https: protocols.
 */
export function sanitizeHttpUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return "";
  try {
    const u = new URL(rawUrl.trim());
    if (u.protocol !== "http:" && u.protocol !== "https:") {
      return "";
    }
    return u.toString();
  } catch {
    return "";
  }
}

/**
 * Normalize URL by stripping common tracking parameters and trailing slashes.
 */
export function normalizeUrl(rawUrl) {
  const safe = sanitizeHttpUrl(rawUrl);
  if (!safe) return "";
  try {
    const u = new URL(safe);
    const dropParams = [
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_term",
      "utm_content",
      "ref",
      "source",
      "fbclid",
      "gclid",
    ];
    for (const p of dropParams) {
      u.searchParams.delete(p);
    }
    u.hash = "";
    return u.toString().replace(/\/$/, "");
  } catch {
    return safe;
  }
}

/**
 * Tokenize a title for cross-source near-duplicate detection.
 */
export function tokenizeTitle(title) {
  return new Set(
    String(title || "")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 3)
  );
}

/**
 * Compute Jaccard similarity between two token sets (0..1).
 */
export function titleSimilarity(titleA, titleB) {
  const a = tokenizeTitle(titleA);
  const b = tokenizeTitle(titleB);
  if (a.size < 3 || b.size < 3) return 0;
  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) intersection += 1;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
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
    const norm = normalizeUrl(url);
    if (norm) updated[norm] = now;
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

/**
 * Fetch raw XML with timeout, retry on transient 429/5xx/network errors,
 * and strip UTF-8 BOM / leading garbage before the first XML tag.
 */
async function fetchXmlWithRetry(url, retries = 1) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        headers: {
          "User-Agent": USER_AGENT,
          Accept:
            "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
        },
      });
      if (!res.ok) {
        const retryable = res.status === 429 || res.status >= 500;
        const err = new Error(`HTTP ${res.status}`);
        if (retryable && attempt < retries) {
          lastErr = err;
          await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
          continue;
        }
        throw err;
      }
      const raw = await res.text();
      // Strip UTF-8 BOM and any stray leading non-tag whitespace/characters before '<'
      const firstTag = raw.indexOf("<");
      return firstTag > 0 ? raw.slice(firstTag) : raw.replace(/^\uFEFF/, "").trimStart();
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
      }
    }
  }
  throw lastErr;
}

async function fetchSingleFeed(feedConfig, cutoffMs, maxItems) {
  try {
    const xml = await fetchXmlWithRetry(feedConfig.url, 1);
    const parsed = await parser.parseString(xml);
    const items = [];
    for (const entry of parsed.items || []) {
      const link = sanitizeHttpUrl(entry.link || entry.guid || "");
      const title = cleanText(entry.title, 200);
      if (!link || !title) continue;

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
        publishedAt: !Number.isNaN(pubTime)
          ? new Date(pubTime).toISOString()
          : new Date().toISOString(),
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
 * Deduplicate items by normalized URL and near-identical titles across outlets.
 */
export function deduplicateItems(rawItems, seenMap = {}, similarityThreshold = 0.68) {
  const localSeen = new Set(Object.keys(seenMap));
  const kept = [];

  for (const item of rawItems) {
    const norm = item.normalizedUrl || normalizeUrl(item.url);
    if (!norm || localSeen.has(norm)) continue;

    const isNearDuplicate = kept.some(
      (existing) => titleSimilarity(existing.title, item.title) >= similarityThreshold
    );
    if (isNearDuplicate) continue;

    localSeen.add(norm);
    kept.push({ ...item, normalizedUrl: norm });
  }

  return kept;
}

/**
 * Fetch all configured RSS feeds with bounded concurrency, BOM cleanup, and deduplication.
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

  const collected = [];
  for (const res of results) {
    if (res.ok) {
      stats.succeededFeeds += 1;
      collected.push(...res.items);
    } else {
      stats.failedFeeds.push({ name: res.feed, error: res.error });
    }
  }

  collected.sort((a, b) => b.publishedMs - a.publishedMs);
  const deduped = deduplicateItems(collected, seenMap);
  const numbered = deduped.map((item, idx) => ({
    id: `item_${idx + 1}`,
    ...item,
  }));

  return { items: numbered, stats };
}
