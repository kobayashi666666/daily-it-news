import fs from "node:fs";
import path from "node:path";
import Parser from "rss-parser";

const FETCH_TIMEOUT_MS = 12_000;
const MAX_XML_BYTES = 2_000_000;
const USER_AGENT =
  "DailyITNewsDigest/5.0 (+https://github.com/kobayashi666666/daily-it-news)";

const parser = new Parser();

const NAMED_HTML_ENTITIES = {
  nbsp: " ",
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  mdash: "—",
  ndash: "–",
  rsquo: "’",
  lsquo: "‘",
  rdquo: "”",
  ldquo: "“",
  hellip: "…",
};

/**
 * Decode common named HTML entities and numeric (decimal/hex) character references.
 */
export function decodeHtmlEntities(str) {
  if (!str) return "";
  return String(str).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity) => {
    const lower = entity.toLowerCase();
    if (lower.startsWith("#x")) {
      const codePoint = parseInt(lower.slice(2), 16);
      if (Number.isInteger(codePoint) && codePoint >= 0 && codePoint <= 0x10ffff) {
        return String.fromCodePoint(codePoint);
      }
      return match;
    }
    if (lower.startsWith("#")) {
      const codePoint = parseInt(lower.slice(1), 10);
      if (Number.isInteger(codePoint) && codePoint >= 0 && codePoint <= 0x10ffff) {
        return String.fromCodePoint(codePoint);
      }
      return match;
    }
    return Object.prototype.hasOwnProperty.call(NAMED_HTML_ENTITIES, lower)
      ? NAMED_HTML_ENTITIES[lower]
      : match;
  });
}

/**
 * Strip HTML tags, CDATA, and decode HTML entities for clean snippets.
 */
export function cleanText(raw, maxLen = 420) {
  if (!raw) return "";
  const stripped = String(raw)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ");
  const text = decodeHtmlEntities(stripped).replace(/\s+/g, " ").trim();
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

function isPrivateOrReservedIpv4(host) {
  const m = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return false;
  const octets = m.slice(1).map(Number);
  if (octets.some((o) => o < 0 || o > 255)) return true;
  const [a, b] = octets;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
  if (a === 169 && b === 254) return true; // Link-local & cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  return false;
}

/**
 * Check that a URL is a valid public http(s) URL and does not target loopback,
 * private networks, link-local metadata endpoints, or local hostnames (SSRF guard).
 */
export function isSafePublicUrl(rawUrl) {
  const safe = sanitizeHttpUrl(rawUrl);
  if (!safe) return false;
  try {
    const u = new URL(safe);
    const rawHost = u.hostname.toLowerCase().replace(/^\[|\]$/g, "");
    if (!rawHost) return false;
    if (
      rawHost === "localhost" ||
      rawHost.endsWith(".localhost") ||
      rawHost.endsWith(".local") ||
      rawHost.endsWith(".internal")
    ) {
      return false;
    }
    if (isPrivateOrReservedIpv4(rawHost)) return false;
    // IPv6 loopback, unspecified, ULA (fc00::/7), link-local (fe80::/10), and IPv4-mapped private ranges
    if (rawHost.includes(":")) {
      if (rawHost === "::1" || rawHost === "::") return false;
      if (rawHost.startsWith("fc") || rawHost.startsWith("fd") || rawHost.startsWith("fe80")) {
        return false;
      }
      const mapped = rawHost.match(/^::ffff:(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/);
      if (mapped && isPrivateOrReservedIpv4(mapped[1])) return false;
      // Hex IPv4-mapped form e.g. ::ffff:7f00:1 or ::ffff:a9fe:a9fe
      const hexMapped = rawHost.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
      if (hexMapped) {
        const hi = parseInt(hexMapped[1], 16);
        const lo = parseInt(hexMapped[2], 16);
        const v4 = `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
        if (isPrivateOrReservedIpv4(v4)) return false;
      }
    }
    return true;
  } catch {
    return false;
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
 * Splits ASCII/Latin words (>=3 chars) and generates 2-grams for contiguous CJK sequences
 * so Japanese and Chinese headlines without spaces are also deduplicated accurately.
 */
export function tokenizeTitle(title) {
  const normalized = String(title || "").toLowerCase();
  const tokens = new Set();

  // Extract CJK contiguous runs as overlapping 2-grams
  const cjkRegex = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]+/g;
  const cjkMatches = normalized.match(cjkRegex) || [];
  for (const run of cjkMatches) {
    if (run.length === 1) {
      continue;
    }
    for (let i = 0; i < run.length - 1; i++) {
      tokens.add(run.slice(i, i + 2));
    }
  }

  // Extract non-CJK alphanumeric word tokens (>=3 chars)
  const latinPart = normalized.replace(cjkRegex, " ").replace(/[^\p{L}\p{N}\s]/gu, " ");
  for (const word of latinPart.split(/\s+/)) {
    if (word.length >= 3) {
      tokens.add(word);
    }
  }

  return tokens;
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

export function loadSeenUrls(seenFilePath, retentionDays = 14, nowMs = Date.now()) {
  if (!fs.existsSync(seenFilePath)) {
    return {};
  }
  try {
    const data = JSON.parse(fs.readFileSync(seenFilePath, "utf8"));
    const cutoff = nowMs - retentionDays * 24 * 60 * 60 * 1000;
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
function parseRetryAfterMs(headerValue, fallbackMs) {
  const raw = String(headerValue || "").trim();
  if (!raw) return fallbackMs;
  const secs = Number(raw);
  if (Number.isFinite(secs) && secs >= 0) {
    return Math.min(3000, Math.max(500, Math.round(secs * 1000)));
  }
  return fallbackMs;
}

/**
 * Fetch raw XML with SSRF check, timeout, 2MB cap, retry on transient 429/5xx/network errors
 * (honoring short Retry-After on 429), and strip UTF-8 BOM / illegal control chars.
 */
async function fetchXmlWithRetry(url, retries = 1) {
  if (!isSafePublicUrl(url)) {
    throw new Error(`Blocked unsafe or non-public URL: ${url}`);
  }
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
          const waitMs =
            res.status === 429
              ? parseRetryAfterMs(res.headers.get("retry-after"), 1200 * (attempt + 1))
              : 800 * (attempt + 1);
          await new Promise((r) => setTimeout(r, waitMs));
          continue;
        }
        throw err;
      }
      const contentLength = Number(res.headers.get("content-length") || 0);
      if (contentLength > MAX_XML_BYTES) {
        throw new Error(`Feed XML exceeds ${MAX_XML_BYTES} bytes (${contentLength})`);
      }
      const raw = (await res.text()).slice(0, MAX_XML_BYTES);
      // Strip illegal XML 1.0 control characters, UTF-8 BOM, and stray leading garbage before '<'
      const sanitized = raw.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "");
      const firstTag = sanitized.indexOf("<");
      return firstTag > 0
        ? sanitized.slice(firstTag)
        : sanitized.replace(/^\uFEFF/, "").trimStart();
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
  const startedAt = Date.now();
  try {
    if (!isSafePublicUrl(feedConfig.url)) {
      throw new Error(`Blocked unsafe feed URL: ${feedConfig.url}`);
    }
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
    return {
      feed: feedConfig.name,
      ok: true,
      items,
      fetchedCount: items.length,
      durationMs: Date.now() - startedAt,
    };
  } catch (err) {
    return {
      feed: feedConfig.name,
      ok: false,
      error: err.message,
      items: [],
      fetchedCount: 0,
      durationMs: Date.now() - startedAt,
    };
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
 * Match user-defined watchlist keywords against article text (case-insensitive word boundary).
 */
export function matchWatchlist(text, watchlist = []) {
  if (!text || !Array.isArray(watchlist) || watchlist.length === 0) return [];
  const matched = [];
  for (const rawKw of watchlist) {
    const kw = String(rawKw || "").trim();
    if (!kw) continue;
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // Use word boundaries for ASCII words; substring match for CJK/symbols
    const isAsciiWord = /^[a-z0-9._-]+$/i.test(kw);
    const pattern = isAsciiWord ? new RegExp(`\\b${escaped}\\b`, "i") : new RegExp(escaped, "i");
    if (pattern.test(text)) {
      matched.push(kw);
    }
  }
  return matched;
}

/**
 * Check if article text matches any user-configured mute keywords (sponsored/PR/webinar noise).
 */
export function matchesMuteKeywords(text, muteKeywords = []) {
  if (!text || !Array.isArray(muteKeywords) || muteKeywords.length === 0) return false;
  return matchWatchlist(text, muteKeywords).length > 0;
}

/**
 * Selectively fetch readable page text (up to 1500 chars) ONLY for articles
 * with sparse RSS snippets (< 80 chars, e.g. Hacker News) to deepen AI summaries
 * while keeping total runtime fast (4s timeout, bounded concurrency).
 */
export async function enrichSparseSnippets(items, maxToEnrich = 10) {
  const targets = items
    .filter((item) => (item.snippet || "").length < 80 && isSafePublicUrl(item.url))
    .slice(0, maxToEnrich);
  if (!targets.length) return 0;

  let enrichedCount = 0;
  await mapWithConcurrency(targets, 5, async (item) => {
    try {
      const res = await fetch(item.url, {
        signal: AbortSignal.timeout(4000),
        headers: {
          "User-Agent": USER_AGENT,
          Accept: "text/html,application/xhtml+xml",
        },
      });
      if (!res.ok) return;
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("text/html")) return;
      const contentLength = Number(res.headers.get("content-length") || 0);
      if (contentLength > 1_500_000) return;

      const html = (await res.text()).slice(0, 300_000);
      // Prefer <article> or <main> content if present
      const mainBlock =
        html.match(/<article[\s\S]*?<\/article>/i)?.[0] ||
        html.match(/<main[\s\S]*?<\/main>/i)?.[0] ||
        html;

      const rawStripped = mainBlock
        .replace(/<(script|style|nav|header|footer|aside|noscript|svg)[\s\S]*?<\/\1>/gi, " ")
        .replace(/<[^>]+>/g, " ");
      const stripped = decodeHtmlEntities(rawStripped).replace(/\s+/g, " ").trim();

      if (stripped.length >= 120) {
        item.snippet = stripped.slice(0, 1500);
        enrichedCount += 1;
      }
    } catch {
      // Soft fail: keep original snippet
    }
  });

  return enrichedCount;
}

/**
 * Fetch all configured RSS feeds with bounded concurrency, BOM cleanup, and deduplication.
 */
export async function fetchAllFeeds(config, seenMap = {}, extraItems = []) {
  const lookbackHours = config.settings?.lookback_hours ?? 36;
  const maxPerFeed = config.settings?.max_items_per_feed ?? 6;
  const concurrency = config.settings?.fetch_concurrency ?? 8;
  const watchlist = config.watchlist || [];
  const muteKeywords = config.mute_keywords || [];
  const cutoffMs = Date.now() - lookbackHours * 60 * 60 * 1000;

  const results = await mapWithConcurrency(config.feeds, concurrency, (feed) =>
    fetchSingleFeed(feed, cutoffMs, maxPerFeed)
  );

  const stats = {
    totalFeeds: config.feeds.length,
    succeededFeeds: 0,
    failedFeeds: [],
    mutedCount: 0,
    feedDetails: [],
  };

  const collected = [...extraItems];
  for (const res of results) {
    stats.feedDetails.push({
      name: res.feed,
      ok: res.ok,
      fetchedCount: res.fetchedCount ?? res.items.length,
      durationMs: res.durationMs ?? null,
      error: res.error || null,
    });
    if (res.ok) {
      stats.succeededFeeds += 1;
      collected.push(...res.items);
    } else {
      stats.failedFeeds.push({ name: res.feed, error: res.error });
    }
  }

  // Filter out muted/sponsored items before watchlist scoring
  const unmuted = [];
  for (const item of collected) {
    const combinedText = `${item.title} ${item.snippet || ""}`;
    if (matchesMuteKeywords(combinedText, muteKeywords)) {
      stats.mutedCount += 1;
      continue;
    }
    item.watchlistMatches = matchWatchlist(combinedText, watchlist);
    unmuted.push(item);
  }

  unmuted.sort((a, b) => {
    const aHit = a.watchlistMatches.length > 0 ? 1 : 0;
    const bHit = b.watchlistMatches.length > 0 ? 1 : 0;
    if (aHit !== bHit) return bHit - aHit;
    return (b.publishedMs || 0) - (a.publishedMs || 0);
  });

  const deduped = deduplicateItems(unmuted, seenMap);

  if (config.settings?.enable_content_enrichment !== false) {
    stats.enrichedCount = await enrichSparseSnippets(deduped, 10);
  }

  const numbered = deduped.map((item, idx) => ({
    id: `item_${idx + 1}`,
    ...item,
  }));

  return { items: numbered, stats };
}
