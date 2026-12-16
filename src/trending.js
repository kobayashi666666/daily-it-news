import { cleanText, normalizeUrl, sanitizeHttpUrl } from "./fetcher.js";

const TRENDING_URL = "https://github.com/trending?since=daily";
const TRENDING_TIMEOUT_MS = 10_000;

/**
 * Parse GitHub Trending HTML into structured repository items.
 * Exported separately for deterministic unit testing.
 */
export function parseGitHubTrendingHtml(html, limit = 5) {
  if (!html || typeof html !== "string") return [];
  const articles = html.match(/<article[^>]*class="[^"]*Box-row[^"]*"[^>]*>[\s\S]*?<\/article>/gi) || [];
  const items = [];

  for (const block of articles) {
    const repoMatch = block.match(/<h2[^>]*>[\s\S]*?<a[^>]*href="\/([^"\s?#]+)"[^>]*>/i);
    if (!repoMatch) continue;
    const repoPath = repoMatch[1].trim();
    if (!repoPath.includes("/")) continue;

    const url = sanitizeHttpUrl(`https://github.com/${repoPath}`);
    if (!url) continue;

    const descMatch = block.match(/<p[^>]*class="[^"]*col-9[^"]*"[^>]*>([\s\S]*?)<\/p>/i);
    const description = descMatch ? cleanText(descMatch[1], 320) : "";

    const langMatch = block.match(/itemprop="programmingLanguage"[^>]*>([\s\S]*?)<\/span>/i);
    const language = langMatch ? cleanText(langMatch[1], 40) : "";

    const starsTodayMatch = block.match(/([\d,]+)\s+stars\s+today/i);
    const starsToday = starsTodayMatch ? starsTodayMatch[1] : "";

    const metaParts = [];
    if (language) metaParts.push(`Language: ${language}`);
    if (starsToday) metaParts.push(`+${starsToday} stars today`);
    const snippet = [description, metaParts.join(" | ")].filter(Boolean).join(" — ");

    items.push({
      title: `${repoPath}${starsToday ? ` (+${starsToday} stars today)` : ""}`,
      url,
      normalizedUrl: normalizeUrl(url),
      source: "GitHub Trending",
      category: "dev",
      region: "Global",
      publishedAt: new Date().toISOString(),
      publishedMs: Date.now(),
      snippet: snippet || "Trending open-source repository on GitHub today.",
      isTrending: true,
    });

    if (items.length >= limit) break;
  }

  return items;
}

/**
 * Fetch today's GitHub Trending repositories. Never throws; fails softly.
 */
export async function fetchGitHubTrending(limit = 5) {
  try {
    const res = await fetch(TRENDING_URL, {
      signal: AbortSignal.timeout(TRENDING_TIMEOUT_MS),
      headers: {
        "User-Agent": "DailyITNewsDigest/3.0 (+https://github.com/kobayashi666666/daily-it-news)",
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9",
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const html = await res.text();
    const items = parseGitHubTrendingHtml(html, limit);
    return { ok: true, items };
  } catch (err) {
    console.warn(`[trending] GitHub Trending fetch skipped: ${err.message}`);
    return { ok: false, items: [], error: err.message };
  }
}
