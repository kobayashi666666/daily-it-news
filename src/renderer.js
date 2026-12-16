import fs from "node:fs";
import path from "node:path";

/**
 * Consistent 1.75px stroke inline SVG icon library (zero emoji structural icons).
 */
const ICONS = {
  archive: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="5" rx="2"/><path d="M4 9v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9"/><path d="M10 13h4"/></svg>`,
  link: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
  sunMoon: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`,
  search: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`,
  arrowUpRight: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 7h10v10"/><path d="M7 17 17 7"/></svg>`,
  arrowRight: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`,
  arrowLeft: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>`,
  sparkles: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/></svg>`,
  globe: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>`,
  clock: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  clear: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`,
  check: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>`,
  bookmark: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>`,
  rss: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11a9 9 0 0 1 9 9"/><path d="M4 4a16 16 0 0 1 16 16"/><circle cx="5" cy="19" r="1"/></svg>`,
};

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatPubTime(isoStr, locale, timeZone) {
  try {
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return "";
    return new Intl.DateTimeFormat(locale.intlLocale, {
      timeZone,
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(d);
  } catch {
    return "";
  }
}

function groupByCategory(items, categories, locale) {
  const map = new Map(categories.map((c) => [c.id, []]));
  for (const item of items) {
    if (!map.has(item.category)) {
      map.set(item.category, []);
    }
    map.get(item.category).push(item);
  }
  return categories
    .map((cat) => {
      const locCat = locale.categories?.[cat.id];
      return {
        ...cat,
        displayName: locCat?.name || cat.name_ja || cat.id,
        shortName: locCat?.short || cat.short_ja || cat.id,
        items: map.get(cat.id) || [],
      };
    })
    .filter((group) => group.items.length > 0);
}

/**
 * Estimate reading time in minutes based on total character count (tuned for CJK + English).
 */
function estimateReadingMinutes(digest) {
  const charCount =
    (digest.editorialIntro || "").length +
    (digest.items || []).reduce(
      (sum, item) => sum + (item.title || "").length + (item.summary || "").length,
      0
    );
  return Math.max(1, Math.round(charCount / 450));
}

/**
 * Maintain incremental full-history search index in docs/search-index.json (up to retentionDays).
 */
export function updateSearchIndex(docsDir, dateSlug, items, retentionDays = 180) {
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

  const cutoffDate = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  // Replace current date's entries cleanly and prune expired dates
  const kept = existing.filter((entry) => entry.date && entry.date !== dateSlug && entry.date >= cutoffDate);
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
export function loadRecentSearchItems(docsDir, days = 7) {
  const indexPath = path.join(docsDir, "search-index.json");
  if (!fs.existsSync(indexPath)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(indexPath, "utf8"));
    if (!Array.isArray(parsed)) return [];
    const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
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
function updateArchiveMetadata(docsDir, currentEntry) {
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
      byKey.set(key, { date: h.date, file: h.file, type: h.type, count: null, lang: null, intro: "" });
    }
  }

  const curType = currentEntry.type || "daily";
  const curFile = currentEntry.file || `${currentEntry.date}.html`;
  byKey.set(`${curType}:${currentEntry.date}`, { ...currentEntry, type: curType, file: curFile });

  const sorted = Array.from(byKey.values()).sort((a, b) => (a.date < b.date ? 1 : -1));
  fs.writeFileSync(metaPath, JSON.stringify(sorted, null, 2) + "\n", "utf8");
  return sorted;
}

function renderWebReportHtml({ dateInfo, digest, grouped, fetchStats, locale, isIndex }) {
  const ui = locale.ui;
  const modeLabel =
    digest.mode === "ai"
      ? `${ui.aiModeLabel} (${escapeHtml(digest.modelUsed)})`
      : ui.fallbackModeLabel;

  const fallbackBanner =
    digest.mode === "fallback"
      ? `<div class="notice-banner" role="status">
          <strong>${escapeHtml(ui.fallbackNoticeTitle)}:</strong> ${escapeHtml(digest.fallbackReason || ui.fallbackIntro)}
        </div>`
      : "";

  const highlightsHtml = digest.highlights.length
    ? `<section class="highlights-section" aria-labelledby="highlights-heading">
        <div class="section-heading-row">
          <h2 id="highlights-heading">${escapeHtml(ui.highlightsTitle)}</h2>
          <span class="section-pill">${ICONS.sparkles}<span>TOP ${digest.highlights.length}</span></span>
        </div>
        <div class="highlights-grid">
          ${digest.highlights
            .map(
              (hl) => `
            <article class="highlight-card">
              <div class="meta-row">
                <span class="source-badge">${escapeHtml(hl.source)}</span>
                <span class="region-badge">${escapeHtml(hl.region)}</span>
              </div>
              <h3 class="highlight-title">
                <a href="${escapeHtml(hl.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(hl.headline)}</a>
              </h3>
              <p class="highlight-body">${escapeHtml(hl.reason)}</p>
              <a class="inline-action" href="${escapeHtml(hl.url)}" target="_blank" rel="noopener noreferrer">
                <span>${escapeHtml(ui.readOriginal)}</span>${ICONS.arrowUpRight}
              </a>
            </article>`
            )
            .join("")}
        </div>
      </section>`
    : "";

  const filterButtonsHtml = grouped
    .map(
      (g) =>
        `<button class="filter-chip" type="button" role="tab" aria-selected="false" data-cat="${escapeHtml(g.id)}" style="--cat-color:${escapeHtml(g.accent)}">
          <span class="chip-dot" aria-hidden="true"></span>
          <span>${escapeHtml(g.shortName)}</span>
          <span class="chip-count">${g.items.length}</span>
        </button>`
    )
    .join("");

  const categoriesHtml = grouped
    .map(
      (group) => `
      <section class="category-section" id="cat-${escapeHtml(group.id)}" data-cat="${escapeHtml(group.id)}">
        <div class="category-heading-row">
          <span class="cat-dot" style="background:${escapeHtml(group.accent)}" aria-hidden="true"></span>
          <h2>${escapeHtml(group.displayName)}</h2>
          <span class="cat-count">${group.items.length} ${escapeHtml(ui.itemsUnit)}</span>
        </div>
        <div class="articles-stack">
          ${group.items
            .map((item) => {
              const showOriginal =
                item.originalTitle &&
                item.originalTitle.trim().toLowerCase() !== item.title.trim().toLowerCase();
              const hasWatchlist = Array.isArray(item.watchlistMatches) && item.watchlistMatches.length > 0;
              const searchBlob = `${item.title} ${item.originalTitle || ""} ${item.summary} ${item.source} ${item.region} ${(item.watchlistMatches || []).join(" ")} ${item.impactTag || ""}`.toLowerCase();
              return `
            <article class="article-card${hasWatchlist ? " is-watched" : ""}" data-search="${escapeHtml(searchBlob)}">
              <div class="meta-row">
                <span class="source-badge" style="--badge-color:${escapeHtml(group.accent)};--badge-bg:${escapeHtml(group.bg_soft)}">${escapeHtml(item.source)}</span>
                <span class="region-badge">${escapeHtml(item.region)}</span>
                ${item.impactTag ? `<span class="impact-badge">${escapeHtml(item.impactTag)}</span>` : ""}
                ${hasWatchlist ? `<span class="watchlist-badge">${escapeHtml(ui.watchlistBadge)}: ${escapeHtml(item.watchlistMatches.slice(0, 3).join(", "))}</span>` : ""}
                <time class="time-stamp" datetime="${escapeHtml(item.publishedAt)}">${ICONS.clock}<span>${escapeHtml(formatPubTime(item.publishedAt, locale, dateInfo.timeZone))} ${escapeHtml(dateInfo.tzShort)}</span></time>
              </div>
              <h3 class="article-title">
                <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.title)}</a>
              </h3>
              ${showOriginal ? `<p class="original-title">${escapeHtml(ui.originalTitleLabel)}: ${escapeHtml(item.originalTitle)}</p>` : ""}
              <p class="article-summary">${escapeHtml(item.summary)}</p>
              <div class="article-footer">
                <button
                  class="bookmark-btn"
                  type="button"
                  data-url="${escapeHtml(item.url)}"
                  data-label-add="${escapeHtml(ui.bookmarkAdd)}"
                  data-label-saved="${escapeHtml(ui.bookmarkSaved)}"
                  aria-pressed="false"
                >
                  ${ICONS.bookmark}<span class="bm-label">${escapeHtml(ui.bookmarkAdd)}</span>
                </button>
                <a class="inline-action" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">
                  <span>${escapeHtml(ui.readOriginal)}</span>${ICONS.arrowUpRight}
                </a>
              </div>
            </article>`;
            })
            .join("")}
        </div>
      </section>`
    )
    .join("");

  const permalinkHref = `${escapeHtml(dateInfo.dateSlug)}.html`;

  return `<!DOCTYPE html>
<html lang="${escapeHtml(locale.htmlLang)}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(ui.brandName)} — ${escapeHtml(dateInfo.dateLabel)}</title>
  <meta name="theme-color" content="#111827" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <link rel="manifest" href="manifest.json" />
  <link rel="icon" type="image/svg+xml" href="icon.svg" />
  <link rel="alternate" type="application/rss+xml" title="${escapeHtml(ui.brandName)} RSS" href="feed.xml" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600&family=Noto+Sans+JP:wght@400;500;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #faf9f6;
      --surface: #ffffff;
      --surface-muted: #f3f2ee;
      --text: #111827;
      --text-secondary: #374151;
      --text-muted: #52525b;
      --border: #e5e5e0;
      --border-strong: #d4d4ce;
      --accent: #1d4ed8;
      --accent-hover: #1e40af;
      --accent-soft: #eff6ff;
      --selection-bg: #dbeafe;
      --selection-text: #1e3a8a;
      --shadow-sm: 0 1px 2px rgba(17, 24, 39, 0.04);
      --shadow-md: 0 4px 16px -4px rgba(17, 24, 39, 0.08), 0 2px 4px -2px rgba(17, 24, 39, 0.04);
      --radius-sm: 8px;
      --radius-md: 12px;
      --radius-lg: 16px;
      --font-sans: "Plus Jakarta Sans", "Noto Sans JP", -apple-system, BlinkMacSystemFont, "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif;
      --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
      --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
    }

    [data-theme="dark"] {
      --bg: #0b0f17;
      --surface: #131926;
      --surface-muted: #1b2334;
      --text: #f1f5f9;
      --text-secondary: #cbd5e1;
      --text-muted: #94a3b8;
      --border: #232d42;
      --border-strong: #33415c;
      --accent: #60a5fa;
      --accent-hover: #93c5fd;
      --accent-soft: rgba(96, 165, 250, 0.14);
      --selection-bg: rgba(96, 165, 250, 0.28);
      --selection-text: #f8fafc;
      --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.25);
      --shadow-md: 0 8px 24px -6px rgba(0, 0, 0, 0.45);
    }

    *, *::before, *::after { box-sizing: border-box; }
    ::selection { background: var(--selection-bg); color: var(--selection-text); }

    html {
      scroll-behavior: smooth;
      scrollbar-color: var(--border-strong) transparent;
      scrollbar-width: thin;
    }

    body {
      margin: 0;
      background: var(--bg);
      color: var(--text);
      font-family: var(--font-sans);
      font-size: 16px;
      line-height: 1.72;
      -webkit-font-smoothing: antialiased;
      text-rendering: optimizeLegibility;
    }

    a {
      color: inherit;
      text-decoration: none;
      text-underline-offset: 3px;
    }

    :focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
      border-radius: 6px;
    }

    .reading-progress {
      position: fixed;
      top: 0;
      left: 0;
      height: 2px;
      width: 0%;
      background: var(--accent);
      z-index: 50;
      transition: width 80ms linear;
    }

    .page-shell {
      max-width: 960px;
      margin: 0 auto;
      padding: 0 24px 80px;
    }

    /* Top Masthead */
    .masthead {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding: 20px 0;
      border-bottom: 1px solid var(--border);
    }

    .brand {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      min-height: 44px;
    }

    .brand-monogram {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      background: var(--text);
      color: var(--bg);
      font-weight: 800;
      font-size: 13px;
      letter-spacing: -0.02em;
      display: grid;
      place-items: center;
    }

    .brand-name {
      font-size: 16px;
      font-weight: 800;
      letter-spacing: -0.02em;
    }

    .masthead-nav {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .nav-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 38px;
      padding: 0 12px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text-secondary);
      font-family: inherit;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: border-color 160ms var(--ease-out), color 160ms var(--ease-out), background 160ms var(--ease-out);
    }

    .nav-btn:hover {
      border-color: var(--border-strong);
      color: var(--text);
      background: var(--surface-muted);
    }

    .icon-btn {
      width: 38px;
      padding: 0;
      justify-content: center;
    }

    /* Editorial Header */
    .edition-header {
      padding: 36px 0 28px;
      border-bottom: 1px solid var(--border);
    }

    .edition-title-row {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px 24px;
      margin-bottom: 14px;
    }

    .edition-header h1 {
      margin: 0;
      font-size: clamp(24px, 3.2vw, 32px);
      font-weight: 800;
      line-height: 1.25;
      letter-spacing: -0.025em;
      text-wrap: balance;
    }

    .edition-date {
      font-family: var(--font-mono);
      font-size: 13px;
      font-weight: 600;
      color: var(--accent);
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }

    .edition-intro {
      margin: 0 0 20px;
      max-width: 68ch;
      font-size: 15.5px;
      color: var(--text-secondary);
      line-height: 1.78;
    }

    .edition-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px 18px;
      font-size: 12.5px;
      color: var(--text-muted);
      font-variant-numeric: tabular-nums;
    }

    .meta-item {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .notice-banner {
      margin-top: 20px;
      padding: 12px 16px;
      border-radius: var(--radius-md);
      border: 1px solid #f59e0b;
      background: #fffbeb;
      color: #78350f;
      font-size: 13.5px;
    }

    [data-theme="dark"] .notice-banner {
      background: rgba(245, 158, 11, 0.12);
      color: #fde68a;
      border-color: rgba(245, 158, 11, 0.35);
    }

    /* Highlights Section */
    .highlights-section {
      padding: 36px 0 8px;
    }

    .section-heading-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 18px;
    }

    .section-heading-row h2 {
      margin: 0;
      font-size: 19px;
      font-weight: 800;
      letter-spacing: -0.015em;
    }

    .section-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-family: var(--font-mono);
      font-size: 11.5px;
      font-weight: 600;
      padding: 4px 10px;
      border-radius: 999px;
      background: var(--accent-soft);
      color: var(--accent);
    }

    .highlights-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 14px;
    }

    .highlight-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 20px;
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
      gap: 10px;
      transition: border-color 180ms var(--ease-out), box-shadow 180ms var(--ease-out);
    }

    .highlight-card:hover {
      border-color: var(--border-strong);
      box-shadow: var(--shadow-md);
    }

    .highlight-title {
      margin: 0;
      font-size: 16px;
      font-weight: 700;
      line-height: 1.45;
      text-wrap: balance;
    }

    .highlight-title a:hover {
      color: var(--accent);
      text-decoration: underline;
    }

    .highlight-body {
      margin: 0;
      font-size: 14px;
      color: var(--text-secondary);
      line-height: 1.68;
      flex: 1;
    }

    /* Sticky Controls Bar: Search + Category Filter */
    .controls-bar {
      position: sticky;
      top: 0;
      z-index: 20;
      background: color-mix(in srgb, var(--bg) 92%, transparent);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      padding: 16px 0 14px;
      margin-top: 24px;
      border-bottom: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .search-wrap {
      position: relative;
      display: flex;
      align-items: center;
    }

    .search-icon {
      position: absolute;
      left: 13px;
      color: var(--text-muted);
      pointer-events: none;
      display: inline-flex;
    }

    .search-input {
      width: 100%;
      min-height: 42px;
      padding: 8px 40px 8px 38px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      font-family: inherit;
      font-size: 14px;
      transition: border-color 150ms var(--ease-out), box-shadow 150ms var(--ease-out);
    }

    .search-input::placeholder {
      color: var(--text-muted);
    }

    .search-input:focus {
      outline: none;
      border-color: var(--accent);
      box-shadow: 0 0 0 3px var(--accent-soft);
    }

    .search-clear {
      position: absolute;
      right: 6px;
      width: 32px;
      height: 32px;
      border: none;
      background: transparent;
      color: var(--text-muted);
      border-radius: 6px;
      cursor: pointer;
      display: none;
      align-items: center;
      justify-content: center;
    }

    .search-clear.visible { display: inline-flex; }
    .search-clear:hover { background: var(--surface-muted); color: var(--text); }

    .filter-row {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .filter-chip {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      min-height: 34px;
      padding: 0 12px;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text-secondary);
      font-family: inherit;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      transition: background 150ms var(--ease-out), border-color 150ms var(--ease-out), color 150ms var(--ease-out);
    }

    .filter-chip:hover {
      border-color: var(--border-strong);
      color: var(--text);
    }

    .filter-chip.active {
      background: var(--text);
      border-color: var(--text);
      color: var(--bg);
    }

    .chip-dot {
      width: 7px;
      height: 7px;
      border-radius: 999px;
      background: var(--cat-color, var(--accent));
    }

    .filter-chip.active .chip-dot {
      background: currentColor;
    }

    .chip-count {
      font-family: var(--font-mono);
      font-size: 11.5px;
      opacity: 0.72;
      font-variant-numeric: tabular-nums;
    }

    /* Category Sections & Article Cards */
    .category-section {
      padding-top: 40px;
    }

    .category-heading-row {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 16px;
    }

    .cat-dot {
      width: 10px;
      height: 10px;
      border-radius: 3px;
      flex-shrink: 0;
    }

    .category-heading-row h2 {
      margin: 0;
      font-size: 18px;
      font-weight: 800;
      letter-spacing: -0.015em;
    }

    .cat-count {
      margin-left: auto;
      font-family: var(--font-mono);
      font-size: 12px;
      color: var(--text-muted);
      font-variant-numeric: tabular-nums;
    }

    .articles-stack {
      display: grid;
      gap: 12px;
    }

    .article-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 20px 22px;
      box-shadow: var(--shadow-sm);
      transition: border-color 180ms var(--ease-out), box-shadow 180ms var(--ease-out);
    }

    .article-card:hover {
      border-color: var(--border-strong);
      box-shadow: var(--shadow-md);
    }

    .meta-row {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 10px;
      font-size: 12px;
    }

    .source-badge {
      font-weight: 700;
      font-size: 11.5px;
      padding: 2px 9px;
      border-radius: 6px;
      background: var(--badge-bg, var(--accent-soft));
      color: var(--badge-color, var(--accent));
    }

    [data-theme="dark"] .source-badge {
      background: var(--surface-muted);
      color: #93c5fd;
    }

    .article-card.is-watched {
      background: color-mix(in srgb, var(--accent-soft) 35%, var(--surface));
      border-color: color-mix(in srgb, var(--accent) 32%, var(--border));
    }

    .impact-badge {
      font-size: 11px;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 6px;
      background: var(--surface-muted);
      color: var(--text-secondary);
    }

    .watchlist-badge {
      font-size: 11px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 6px;
      background: #fef3c7;
      color: #92400e;
    }

    [data-theme="dark"] .watchlist-badge {
      background: rgba(245, 158, 11, 0.18);
      color: #fcd34d;
    }

    .region-badge {
      font-family: var(--font-mono);
      font-size: 11px;
      font-weight: 600;
      padding: 2px 7px;
      border-radius: 6px;
      background: var(--surface-muted);
      color: var(--text-muted);
    }

    .time-stamp {
      margin-left: auto;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-family: var(--font-mono);
      font-size: 11.5px;
      color: var(--text-muted);
      font-variant-numeric: tabular-nums;
    }

    .article-title {
      margin: 0 0 6px;
      font-size: 17px;
      font-weight: 700;
      line-height: 1.45;
      letter-spacing: -0.01em;
      text-wrap: balance;
    }

    .article-title a:hover {
      color: var(--accent);
      text-decoration: underline;
    }

    .original-title {
      margin: 0 0 10px;
      font-size: 12.5px;
      color: var(--text-muted);
      line-height: 1.5;
    }

    .article-summary {
      margin: 0 0 14px;
      max-width: 68ch;
      font-size: 14.5px;
      color: var(--text-secondary);
      line-height: 1.75;
    }

    .article-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .bookmark-btn {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      min-height: 32px;
      padding: 4px 10px;
      border-radius: 6px;
      border: 1px solid var(--border);
      background: transparent;
      color: var(--text-muted);
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
      transition: all 150ms var(--ease-out);
    }

    .bookmark-btn:hover {
      border-color: var(--border-strong);
      color: var(--text);
      background: var(--surface-muted);
    }

    .bookmark-btn[aria-pressed="true"] {
      border-color: var(--accent);
      background: var(--accent-soft);
      color: var(--accent);
    }

    .bookmark-btn[aria-pressed="true"] svg {
      fill: currentColor;
    }

    .inline-action {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 13px;
      font-weight: 700;
      color: var(--accent);
      min-height: 32px;
      padding: 2px 4px;
    }

    .inline-action:hover {
      color: var(--accent-hover);
      text-decoration: underline;
    }

    .empty-state {
      display: none;
      margin-top: 32px;
      padding: 36px 24px;
      text-align: center;
      border: 1px dashed var(--border-strong);
      border-radius: var(--radius-md);
      color: var(--text-muted);
      font-size: 14.5px;
    }

    .empty-state.visible { display: block; }

    /* Footer */
    .page-footer {
      margin-top: 56px;
      padding-top: 24px;
      border-top: 1px solid var(--border);
      font-size: 13px;
      color: var(--text-muted);
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    @media (max-width: 640px) {
      .page-shell { padding: 0 16px 64px; }
      .edition-header { padding: 24px 0 20px; }
      .article-card { padding: 16px; }
      .time-stamp { margin-left: 0; }
    }

    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        transition-duration: 0.01ms !important;
        scroll-behavior: auto !important;
      }
    }
  </style>
</head>
<body>
  <div class="reading-progress" id="readingProgress" aria-hidden="true"></div>
  <div class="page-shell">
    <header class="masthead">
      <a class="brand" href="index.html">
        <span class="brand-monogram" aria-hidden="true">IT</span>
        <span class="brand-name">${escapeHtml(ui.brandName)}</span>
      </a>
      <nav class="masthead-nav" aria-label="Primary">
        <a class="nav-btn" id="latestEditionBtn" href="index.html" style="display:none;">${ICONS.arrowLeft}<span>${escapeHtml(ui.latestLink)}</span></a>
        <button class="nav-btn" id="copyPermalinkBtn" type="button" data-slug="${escapeHtml(dateInfo.dateSlug)}" data-label="${escapeHtml(ui.copyLink)}" data-copied="${escapeHtml(ui.copiedLink)}">
          ${ICONS.link}<span class="copy-label">${escapeHtml(ui.copyLink)}</span>
        </button>
        <a class="nav-btn" href="archive.html">${ICONS.archive}<span>${escapeHtml(ui.archiveLink)}</span></a>
        <button class="nav-btn icon-btn" id="themeToggle" type="button" aria-label="${escapeHtml(ui.themeToggleLabel)}" title="${escapeHtml(ui.themeToggleLabel)}">
          ${ICONS.sunMoon}
        </button>
      </nav>
    </header>

    <section class="edition-header">
      <div class="edition-title-row">
        <h1>${escapeHtml(ui.heroTitle)}</h1>
        <span class="edition-date">${escapeHtml(dateInfo.dateLabel)}</span>
      </div>
      <p class="edition-intro">${escapeHtml(digest.editorialIntro)}</p>
      <div class="edition-meta">
        <span class="meta-item">${ICONS.sparkles}<span>${digest.items.length} ${escapeHtml(ui.itemsUnit)}</span></span>
        <span class="meta-item">${ICONS.clock}<span>${escapeHtml(ui.readingTimePrefix)} ${estimateReadingMinutes(digest)} ${escapeHtml(ui.readingTimeSuffix)}</span></span>
        <span class="meta-item">${ICONS.globe}<span>${escapeHtml(ui.sourcesLabel)} ${fetchStats.succeededFeeds}/${fetchStats.totalFeeds}</span></span>
        <span class="meta-item"><span>${modeLabel}</span></span>
        <span class="meta-item"><span>${escapeHtml(dateInfo.generatedTime)}</span></span>
      </div>
      ${fallbackBanner}
    </section>

    ${highlightsHtml}

    <div class="controls-bar">
      <div class="search-wrap">
        <span class="search-icon">${ICONS.search}</span>
        <input
          id="searchInput"
          class="search-input"
          type="search"
          placeholder="${escapeHtml(ui.searchPlaceholder)}"
          aria-label="${escapeHtml(ui.searchPlaceholder)}"
          autocomplete="off"
        />
        <button id="searchClear" class="search-clear" type="button" aria-label="${escapeHtml(ui.searchClear)}">${ICONS.clear}</button>
      </div>
      <div class="filter-row" role="tablist" aria-label="Categories">
        <button class="filter-chip active" type="button" role="tab" aria-selected="true" data-cat="all">
          <span>${escapeHtml(ui.allCategories)}</span>
          <span class="chip-count">${digest.items.length}</span>
        </button>
        ${filterButtonsHtml}
        <button class="filter-chip" type="button" role="tab" aria-selected="false" data-cat="saved" id="savedFilterChip">
          ${ICONS.bookmark}
          <span>${escapeHtml(ui.savedFilter)}</span>
          <span class="chip-count" id="savedCount">0</span>
        </button>
      </div>
    </div>

    <main id="digestMain">
      ${categoriesHtml || `<p class="empty-state visible">${escapeHtml(ui.emptyIntro)}</p>`}
      <p class="empty-state" id="emptySearchState">${escapeHtml(ui.noSearchMatches)}</p>
    </main>

    <footer class="page-footer">
      <span>${escapeHtml(ui.footerSourceNote)}</span>
      <div style="display:flex;align-items:center;gap:14px;">
        <a class="inline-action" href="feed.xml">${ICONS.rss}<span>${escapeHtml(ui.rssFeedLabel)}</span></a>
        <a class="inline-action" href="archive.html"><span>${escapeHtml(ui.openArchive)}</span>${ICONS.arrowRight}</a>
      </div>
    </footer>
  </div>

  <script>
    (function () {
      const root = document.documentElement;
      const saved = localStorage.getItem("daily-it-theme");
      if (saved === "dark" || (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
        root.setAttribute("data-theme", "dark");
      }

      function toggleTheme() {
        const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        root.setAttribute("data-theme", next);
        localStorage.setItem("daily-it-theme", next);
      }

      document.getElementById("themeToggle").addEventListener("click", toggleTheme);

      // Copy permanent date URL with clear visual confirmation
      const copyBtn = document.getElementById("copyPermalinkBtn");
      if (copyBtn) {
        copyBtn.addEventListener("click", async () => {
          const slug = copyBtn.getAttribute("data-slug");
          const permalink = new URL(slug + ".html", window.location.href).href;
          try {
            await navigator.clipboard.writeText(permalink);
            const labelEl = copyBtn.querySelector(".copy-label");
            const original = copyBtn.getAttribute("data-label");
            labelEl.textContent = copyBtn.getAttribute("data-copied");
            setTimeout(() => {
              labelEl.textContent = original;
            }, 1800);
          } catch {
            window.location.href = permalink;
          }
        });
      }

      // Show "Latest Edition" button ONLY when viewing an older archived date
      const latestBtn = document.getElementById("latestEditionBtn");
      const currentSlug = copyBtn ? copyBtn.getAttribute("data-slug") : "";
      if (latestBtn && currentSlug) {
        fetch("archive.json", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .then((list) => {
            if (Array.isArray(list)) {
              const latestDaily = list.find((e) => (e.type || "daily") === "daily");
              if (latestDaily && latestDaily.date && latestDaily.date !== currentSlug) {
                latestBtn.style.display = "inline-flex";
              }
            }
          })
          .catch(() => {});
      }

      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.register("./sw.js").catch(() => {});
      }

      const progressEl = document.getElementById("readingProgress");
      window.addEventListener("scroll", () => {
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const pct = docHeight > 0 ? Math.min(100, (window.scrollY / docHeight) * 100) : 0;
        progressEl.style.width = pct + "%";
      }, { passive: true });

      const chips = Array.from(document.querySelectorAll(".filter-chip"));
      const sections = Array.from(document.querySelectorAll(".category-section"));
      const searchInput = document.getElementById("searchInput");
      const searchClear = document.getElementById("searchClear");
      const emptySearchState = document.getElementById("emptySearchState");
      const bookmarkBtns = Array.from(document.querySelectorAll(".bookmark-btn"));
      const savedCountEl = document.getElementById("savedCount");
      const BOOKMARK_KEY = "daily-it-bookmarks-v1";
      let activeCat = "all";

      function loadBookmarks() {
        try {
          const arr = JSON.parse(localStorage.getItem(BOOKMARK_KEY) || "[]");
          return new Set(Array.isArray(arr) ? arr : []);
        } catch {
          return new Set();
        }
      }

      const bookmarks = loadBookmarks();

      function syncBookmarksUi() {
        let onPageCount = 0;
        bookmarkBtns.forEach((btn) => {
          const url = btn.getAttribute("data-url");
          const isSaved = bookmarks.has(url);
          if (isSaved) onPageCount += 1;
          btn.setAttribute("aria-pressed", String(isSaved));
          const label = btn.querySelector(".bm-label");
          if (label) {
            label.textContent = isSaved
              ? btn.getAttribute("data-label-saved")
              : btn.getAttribute("data-label-add");
          }
        });
        if (savedCountEl) savedCountEl.textContent = String(onPageCount);
      }

      bookmarkBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          const url = btn.getAttribute("data-url");
          if (bookmarks.has(url)) {
            bookmarks.delete(url);
          } else {
            bookmarks.add(url);
          }
          localStorage.setItem(BOOKMARK_KEY, JSON.stringify(Array.from(bookmarks)));
          syncBookmarksUi();
          if (activeCat === "saved") applyFilters();
        });
      });

      syncBookmarksUi();

      function applyFilters() {
        const q = searchInput.value.trim().toLowerCase();
        searchClear.classList.toggle("visible", q.length > 0);
        let visibleTotal = 0;

        sections.forEach((sec) => {
          const catMatch =
            activeCat === "all" ||
            activeCat === "saved" ||
            sec.getAttribute("data-cat") === activeCat;
          if (!catMatch) {
            sec.style.display = "none";
            return;
          }
          const cards = Array.from(sec.querySelectorAll(".article-card"));
          let visibleInCat = 0;
          cards.forEach((card) => {
            const hay = card.getAttribute("data-search") || "";
            const btn = card.querySelector(".bookmark-btn");
            const isSaved = btn ? bookmarks.has(btn.getAttribute("data-url")) : false;
            const savedMatch = activeCat !== "saved" || isSaved;
            const hit = savedMatch && (!q || hay.includes(q));
            card.style.display = hit ? "" : "none";
            if (hit) visibleInCat += 1;
          });
          sec.style.display = visibleInCat > 0 ? "" : "none";
          visibleTotal += visibleInCat;
        });

        emptySearchState.classList.toggle("visible", visibleTotal === 0 && sections.length > 0);
      }

      chips.forEach((chip) => {
        chip.addEventListener("click", () => {
          activeCat = chip.getAttribute("data-cat");
          chips.forEach((c) => {
            const isActive = c === chip;
            c.classList.toggle("active", isActive);
            c.setAttribute("aria-selected", String(isActive));
          });
          applyFilters();
        });
      });

      searchInput.addEventListener("input", applyFilters);
      searchClear.addEventListener("click", () => {
        searchInput.value = "";
        searchInput.focus();
        applyFilters();
      });

      document.addEventListener("keydown", (e) => {
        if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") {
          if (e.key === "Escape") {
            searchInput.blur();
          }
          return;
        }
        if (e.key === "/") {
          e.preventDefault();
          searchInput.focus();
        } else if (e.key === "t" || e.key === "T") {
          toggleTheme();
        }
      });
    })();
  </script>
</body>
</html>`;
}

function renderArchiveHtml(entries, latestDateSlug, locale) {
  const ui = locale.ui;
  const weeklyEntries = entries.filter((e) => e.type === "weekly");
  const dailyEntries = entries.filter((e) => (e.type || "daily") === "daily");

  const renderCard = (entry, idx) => `
      <a class="archive-card" href="${escapeHtml(entry.file || `${entry.date}.html`)}">
        <div class="archive-top">
          <span class="archive-date">${escapeHtml(entry.date)}</span>
          <span class="archive-tag ${idx === 0 ? "is-latest" : ""}">${escapeHtml(idx === 0 ? ui.latestBadge : ui.archiveBadge)}</span>
          ${entry.count ? `<span class="archive-count">${entry.count} ${escapeHtml(ui.itemsUnit)}</span>` : ""}
          <span class="archive-open">${escapeHtml(ui.openLabel)} ${ICONS.arrowRight}</span>
        </div>
        ${entry.intro ? `<p class="archive-intro">${escapeHtml(entry.intro)}</p>` : ""}
      </a>`;

  const weeklySectionHtml = weeklyEntries.length
    ? `<section class="archive-section">
        <h2 class="archive-section-title">${escapeHtml(ui.weeklySectionTitle)}</h2>
        <div class="archive-list">${weeklyEntries.map(renderCard).join("")}</div>
      </section>`
    : "";

  const dailySectionHtml = `<section class="archive-section">
      <h2 class="archive-section-title">${escapeHtml(ui.dailySectionTitle)}</h2>
      <div class="archive-list">${dailyEntries.map(renderCard).join("") || `<p>${escapeHtml(ui.emptyIntro)}</p>`}</div>
    </section>`;

  return `<!DOCTYPE html>
<html lang="${escapeHtml(locale.htmlLang)}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(ui.archivePageTitle)} — ${escapeHtml(ui.brandName)}</title>
  <meta name="theme-color" content="#111827" />
  <link rel="manifest" href="manifest.json" />
  <link rel="icon" type="image/svg+xml" href="icon.svg" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600&family=Noto+Sans+JP:wght@400;500;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #faf9f6;
      --surface: #ffffff;
      --surface-muted: #f3f2ee;
      --text: #111827;
      --text-secondary: #374151;
      --text-muted: #52525b;
      --border: #e5e5e0;
      --border-strong: #d4d4ce;
      --accent: #1d4ed8;
      --accent-soft: #eff6ff;
      --font-sans: "Plus Jakarta Sans", "Noto Sans JP", -apple-system, BlinkMacSystemFont, sans-serif;
      --font-mono: "JetBrains Mono", ui-monospace, monospace;
    }
    [data-theme="dark"] {
      --bg: #0b0f17;
      --surface: #131926;
      --surface-muted: #1b2334;
      --text: #f1f5f9;
      --text-secondary: #cbd5e1;
      --text-muted: #94a3b8;
      --border: #232d42;
      --border-strong: #33415c;
      --accent: #60a5fa;
      --accent-soft: rgba(96, 165, 250, 0.14);
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--text);
      font-family: var(--font-sans);
      line-height: 1.7;
    }
    a { color: inherit; text-decoration: none; }
    .container { max-width: 840px; margin: 0 auto; padding: 28px 24px 72px; }
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding-bottom: 18px;
      border-bottom: 1px solid var(--border);
      margin-bottom: 20px;
    }
    h1 { margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.02em; }
    .back-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 13px;
      font-weight: 600;
      padding: 8px 12px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text-secondary);
    }
    .back-btn:hover { border-color: var(--border-strong); color: var(--text); }
    .subtitle { margin: 0 0 18px; font-size: 14.5px; color: var(--text-muted); }
    .history-search-wrap { position: relative; margin-bottom: 26px; }
    .history-search-icon {
      position: absolute;
      left: 14px;
      top: 50%;
      transform: translateY(-50%);
      color: var(--text-muted);
      pointer-events: none;
      display: inline-flex;
    }
    .history-search-input {
      width: 100%;
      min-height: 44px;
      padding: 10px 16px 10px 40px;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      font-family: inherit;
      font-size: 14.5px;
    }
    .history-search-input:focus {
      outline: none;
      border-color: var(--accent);
      box-shadow: 0 0 0 3px var(--accent-soft);
    }
    .search-results { display: none; margin-bottom: 28px; }
    .search-results.visible { display: block; }
    .search-status { font-size: 13px; font-weight: 700; color: var(--text-muted); margin: 0 0 12px; }
    .hit-card {
      display: block;
      padding: 16px 18px;
      margin-bottom: 10px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
    }
    .hit-card:hover { border-color: var(--accent); }
    .hit-meta { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; font-size: 12px; color: var(--text-muted); margin-bottom: 6px; font-family: var(--font-mono); }
    .hit-source { font-family: var(--font-sans); font-weight: 700; color: var(--accent); background: var(--accent-soft); padding: 1px 8px; border-radius: 5px; }
    .hit-title { margin: 0 0 5px; font-size: 15.5px; font-weight: 700; line-height: 1.45; }
    .hit-summary { margin: 0; font-size: 13.5px; color: var(--text-secondary); line-height: 1.65; }
    .archive-section { margin-bottom: 32px; }
    .archive-section-title { margin: 0 0 14px; font-size: 16px; font-weight: 800; color: var(--text-secondary); }
    .archive-list { display: grid; gap: 12px; }
    .archive-card {
      display: block;
      padding: 18px 20px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      transition: border-color 160ms ease;
    }
    .archive-card:hover { border-color: var(--accent); }
    .archive-top { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .archive-date {
      font-family: var(--font-mono);
      font-size: 15.5px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }
    .archive-tag {
      font-size: 11px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--surface-muted);
      color: var(--text-muted);
    }
    .archive-tag.is-latest {
      background: var(--accent-soft);
      color: var(--accent);
    }
    .archive-count {
      font-family: var(--font-mono);
      font-size: 12px;
      color: var(--text-muted);
    }
    .archive-open {
      margin-left: auto;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 13px;
      font-weight: 700;
      color: var(--accent);
    }
    .archive-intro {
      margin: 10px 0 0;
      font-size: 13.5px;
      color: var(--text-secondary);
      line-height: 1.65;
    }
  </style>
</head>
<body>
  <div class="container">
    <header class="header">
      <h1>${escapeHtml(ui.archivePageTitle)}</h1>
      <a class="back-btn" href="${escapeHtml(latestDateSlug || "index")}.html">${ICONS.arrowLeft}<span>${escapeHtml(ui.backToLatest)}</span></a>
    </header>
    <p class="subtitle">
      ${escapeHtml(ui.archiveSubtitle)} (${escapeHtml(ui.totalIssuesPrefix)} ${entries.length} ${escapeHtml(ui.totalIssuesSuffix)})
    </p>
    <div class="history-search-wrap">
      <span class="history-search-icon">${ICONS.search}</span>
      <input
        id="historySearchInput"
        class="history-search-input"
        type="search"
        placeholder="${escapeHtml(ui.archiveSearchPlaceholder)}"
        aria-label="${escapeHtml(ui.archiveSearchPlaceholder)}"
        autocomplete="off"
      />
    </div>
    <section class="search-results" id="searchResults" aria-live="polite"></section>
    <div id="archiveDirectory">
      ${weeklySectionHtml}
      ${dailySectionHtml}
    </div>
  </div>
  <script>
    (function () {
      const saved = localStorage.getItem("daily-it-theme");
      if (saved === "dark" || (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
        document.documentElement.setAttribute("data-theme", "dark");
      }

      const input = document.getElementById("historySearchInput");
      const resultsBox = document.getElementById("searchResults");
      const directory = document.getElementById("archiveDirectory");
      let indexCache = null;

      function esc(s) {
        return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
      }

      async function loadIndex() {
        if (indexCache !== null) return indexCache;
        try {
          const res = await fetch("search-index.json", { cache: "no-store" });
          indexCache = res.ok ? await res.json() : [];
        } catch {
          indexCache = [];
        }
        return indexCache;
      }

      input.addEventListener("input", async () => {
        const q = input.value.trim().toLowerCase();
        if (!q) {
          resultsBox.classList.remove("visible");
          resultsBox.innerHTML = "";
          directory.style.display = "";
          return;
        }
        const items = await loadIndex();
        const hits = items
          .filter((item) => {
            const hay = (item.title + " " + (item.originalTitle || "") + " " + item.summary + " " + item.source + " " + item.category).toLowerCase();
            return hay.includes(q);
          })
          .slice(0, 40);

        directory.style.display = "none";
        resultsBox.classList.add("visible");

        if (!hits.length) {
          resultsBox.innerHTML = '<p class="search-status">${escapeHtml(ui.noSearchMatches)}</p>';
          return;
        }

        const header = '<p class="search-status">${escapeHtml(ui.archiveSearchMatchesPrefix)}: ' + hits.length + ' ${escapeHtml(ui.itemsUnit)}</p>';
        const cards = hits.map((h) => (
          '<a class="hit-card" href="' + esc(h.url) + '" target="_blank" rel="noopener noreferrer">' +
            '<div class="hit-meta"><span class="hit-source">' + esc(h.source) + '</span><span>' + esc(h.date) + '</span></div>' +
            '<h3 class="hit-title">' + esc(h.title) + '</h3>' +
            '<p class="hit-summary">' + esc(h.summary) + '</p>' +
          '</a>'
        )).join("");
        resultsBox.innerHTML = header + cards;
      });
    })();
  </script>
</body>
</html>`;
}

/**
 * Render Gmail-compatible HTML email (strictly inline styles + table outer container).
 */
function renderEmailHtml({ dateInfo, digest, grouped, locale, dailyWebUrl, archiveWebUrl, healthAlerts = [] }) {
  const ui = locale.ui;

  const healthAlertBlock = healthAlerts.length
    ? `<tr>
        <td style="padding:14px 28px;background:#fffbeb;border-top:1px solid #fde68a;font-size:12px;color:#92400e;line-height:1.6;">
          <strong>${escapeHtml(ui.healthWarningTitle)}:</strong> ${escapeHtml(ui.healthWarningPrefix)}
          ${healthAlerts.map((a) => `${escapeHtml(a.name)} (${a.consecutiveFailures}d)`).join(", ")}
        </td>
      </tr>`
    : "";

  const ctaBlock = dailyWebUrl
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:20px 0 4px;">
        <tr>
          <td>
            <a href="${escapeHtml(dailyWebUrl)}" target="_blank" style="display:inline-block;background:#2563eb;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;padding:11px 20px;border-radius:8px;">
              ${escapeHtml(ui.openWebReport)} &rarr;
            </a>
            ${
              archiveWebUrl
                ? `<a href="${escapeHtml(archiveWebUrl)}" target="_blank" style="display:inline-block;margin-left:14px;color:#93c5fd;font-size:13px;font-weight:600;text-decoration:underline;">${escapeHtml(ui.openArchive)}</a>`
                : ""
            }
          </td>
        </tr>
      </table>`
    : "";

  const highlightsRows = digest.highlights.length
    ? `<tr>
        <td style="padding:24px 28px 8px;">
          <h2 style="margin:0 0 14px;font-size:16px;font-weight:800;color:#111827;letter-spacing:-0.01em;">
            ${escapeHtml(ui.highlightsTitle)} (TOP ${digest.highlights.length})
          </h2>
          ${digest.highlights
            .map(
              (hl) => `
            <div style="background:#faf9f6;border:1px solid #e5e5e0;border-radius:10px;padding:14px 16px;margin-bottom:10px;">
              <div style="font-size:11.5px;font-weight:700;color:#1d4ed8;margin-bottom:5px;">
                ${escapeHtml(hl.source)} &middot; ${escapeHtml(hl.region)}
              </div>
              <div style="font-size:15px;font-weight:700;line-height:1.45;margin-bottom:5px;">
                <a href="${escapeHtml(hl.url)}" target="_blank" style="color:#111827;text-decoration:none;">${escapeHtml(hl.headline)}</a>
              </div>
              <div style="font-size:13.5px;color:#374151;line-height:1.65;">
                ${escapeHtml(hl.reason)}
              </div>
            </div>`
            )
            .join("")}
        </td>
      </tr>`
    : "";

  const categoryRows = grouped
    .map(
      (group) => `
      <tr>
        <td style="padding:18px 28px 6px;">
          <h2 style="margin:0 0 12px;font-size:16px;font-weight:800;color:#111827;padding-bottom:8px;border-bottom:2px solid ${escapeHtml(group.accent)};">
            ${escapeHtml(group.displayName)} <span style="font-size:12px;color:#52525b;font-weight:600;">(${group.items.length} ${escapeHtml(ui.itemsUnit)})</span>
          </h2>
          ${group.items
            .map((item) => {
              const showOriginal =
                item.originalTitle &&
                item.originalTitle.trim().toLowerCase() !== item.title.trim().toLowerCase();
              return `
            <div style="border-bottom:1px solid #f1f1ec;padding:12px 0 14px;">
              <div style="font-size:11.5px;color:#52525b;margin-bottom:5px;">
                <span style="display:inline-block;background:${escapeHtml(group.bg_soft)};color:${escapeHtml(group.accent)};font-weight:700;padding:2px 8px;border-radius:5px;margin-right:6px;">${escapeHtml(item.source)}</span>
                <span>${escapeHtml(item.region)}</span> &middot; <span>${escapeHtml(formatPubTime(item.publishedAt, locale, dateInfo.timeZone))} ${escapeHtml(dateInfo.tzShort)}</span>
              </div>
              <div style="font-size:15px;font-weight:700;line-height:1.45;margin-bottom:4px;">
                <a href="${escapeHtml(item.url)}" target="_blank" style="color:#111827;text-decoration:none;">${escapeHtml(item.title)}</a>
              </div>
              ${
                showOriginal
                  ? `<div style="font-size:12px;color:#6b7280;line-height:1.45;margin-bottom:6px;">${escapeHtml(ui.originalTitleLabel)}: ${escapeHtml(item.originalTitle)}</div>`
                  : ""
              }
              <div style="font-size:13.5px;color:#374151;line-height:1.68;margin-bottom:6px;">
                ${escapeHtml(item.summary)}
              </div>
              <div>
                <a href="${escapeHtml(item.url)}" target="_blank" style="font-size:12.5px;font-weight:700;color:#1d4ed8;text-decoration:none;">${escapeHtml(ui.readOriginal)} &nearr;</a>
              </div>
            </div>`;
            })
            .join("")}
        </td>
      </tr>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="${escapeHtml(locale.htmlLang)}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(ui.brandName)} ${escapeHtml(dateInfo.dateSlug)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f3f2ee;font-family:-apple-system,BlinkMacSystemFont,'Hiragino Kaku Gothic ProN','Noto Sans JP','Segoe UI',sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f3f2ee;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="660" cellspacing="0" cellpadding="0" style="max-width:660px;width:100%;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e5e5e0;">
          <tr>
            <td style="background:#111827;padding:28px 28px 24px;color:#ffffff;">
              <div style="font-size:12px;font-weight:700;color:#93c5fd;letter-spacing:0.04em;margin-bottom:8px;">
                ${escapeHtml(ui.brandName.toUpperCase())} &middot; ${escapeHtml(dateInfo.dateLabel)}
              </div>
              <h1 style="margin:0 0 12px;font-size:22px;line-height:1.35;color:#ffffff;font-weight:800;">
                ${escapeHtml(ui.emailTitle)}
              </h1>
              <p style="margin:0;font-size:14px;line-height:1.68;color:#d1d5db;">
                ${escapeHtml(digest.editorialIntro)}
              </p>
              ${ctaBlock}
            </td>
          </tr>
          ${highlightsRows}
          ${categoryRows}
          ${healthAlertBlock}
          <tr>
            <td style="padding:20px 28px 24px;background:#faf9f6;border-top:1px solid #e5e5e0;font-size:12px;color:#52525b;line-height:1.65;">
              ${escapeHtml(ui.footerSourceNote)}<br />
              ${
                dailyWebUrl
                  ? `${escapeHtml(ui.footerEmailPermalink)}: <a href="${escapeHtml(dailyWebUrl)}" style="color:#1d4ed8;">${escapeHtml(dailyWebUrl)}</a>`
                  : ""
              }
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function renderPlainText({ dateInfo, digest, grouped, locale, dailyWebUrl }) {
  const ui = locale.ui;
  const lines = [
    `${ui.brandName} — ${dateInfo.dateLabel}`,
    dailyWebUrl ? `${ui.openWebReport}: ${dailyWebUrl}` : "",
    "",
    digest.editorialIntro,
    "",
  ];
  for (const group of grouped) {
    lines.push(`=== ${group.displayName} ===`);
    for (const item of group.items) {
      lines.push(`- ${item.title} [${item.source}]`);
      lines.push(`  ${item.summary}`);
      lines.push(`  ${item.url}`);
    }
    lines.push("");
  }
  return lines.filter((l) => l !== undefined).join("\n");
}

function escapeXml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function renderRssFeedXml({ dateInfo, digest, locale, siteBaseUrl }) {
  const ui = locale.ui;
  const base = siteBaseUrl || "https://kobayashi666666.github.io/daily-it-news";
  const channelLink = `${base}/`;
  const selfLink = `${base}/feed.xml`;
  const buildDate = new Date().toUTCString();

  const itemsXml = digest.items
    .map((item) => {
      const pubDate = (() => {
        const d = new Date(item.publishedAt);
        return Number.isNaN(d.getTime()) ? buildDate : d.toUTCString();
      })();
      return `    <item>
      <title>${escapeXml(`[${item.source}] ${item.title}`)}</title>
      <link>${escapeXml(item.url)}</link>
      <guid isPermaLink="true">${escapeXml(item.url)}</guid>
      <pubDate>${pubDate}</pubDate>
      <category>${escapeXml(item.category)}</category>
      <description>${escapeXml(item.summary)}</description>
    </item>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(ui.brandName)} — ${escapeXml(ui.heroTitle)}</title>
    <link>${escapeXml(channelLink)}</link>
    <atom:link href="${escapeXml(selfLink)}" rel="self" type="application/rss+xml" />
    <description>${escapeXml(digest.editorialIntro || ui.heroTitle)}</description>
    <language>${escapeXml(locale.htmlLang)}</language>
    <lastBuildDate>${buildDate}</lastBuildDate>
${itemsXml}
  </channel>
</rss>
`;
}

export function renderAllOutputs({
  docsDir,
  dateInfo,
  config,
  digest,
  fetchStats,
  locale,
  siteBaseUrl,
  healthAlerts = [],
}) {
  fs.mkdirSync(docsDir, { recursive: true });

  const grouped = groupByCategory(digest.items, config.categories, locale);

  const dailyFileName = `${dateInfo.dateSlug}.html`;
  const dailyFilePath = path.join(docsDir, dailyFileName);
  const indexFilePath = path.join(docsDir, "index.html");
  const archiveFilePath = path.join(docsDir, "archive.html");
  const rssFilePath = path.join(docsDir, "feed.xml");

  const dailyHtml = renderWebReportHtml({
    dateInfo,
    digest,
    grouped,
    fetchStats,
    locale,
    isIndex: false,
  });
  const indexHtml = renderWebReportHtml({
    dateInfo,
    digest,
    grouped,
    fetchStats,
    locale,
    isIndex: true,
  });

  fs.writeFileSync(dailyFilePath, dailyHtml, "utf8");
  fs.writeFileSync(indexFilePath, indexHtml, "utf8");

  const rssXml = renderRssFeedXml({ dateInfo, digest, locale, siteBaseUrl });
  fs.writeFileSync(rssFilePath, rssXml, "utf8");

  const retentionDays = config.settings?.search_index_retention_days ?? 180;
  updateSearchIndex(docsDir, dateInfo.dateSlug, digest.items, retentionDays);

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
}) {
  fs.mkdirSync(docsDir, { recursive: true });
  const ui = locale.ui;
  const weeklyFileName = `weekly-${weekSlug}.html`;
  const weeklyFilePath = path.join(docsDir, weeklyFileName);

  const trendsHtml = (weekly.trends || [])
    .map(
      (t) => `
      <article class="trend-card">
        <h3>${escapeHtml(t.theme)}</h3>
        <p>${escapeHtml(t.analysis)}</p>
        ${
          t.sources?.length
            ? `<div class="trend-sources">${t.sources
                .map(
                  (s) =>
                    `<a href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.source)}: ${escapeHtml(s.title)} &nearr;</a>`
                )
                .join("")}</div>`
            : ""
        }
      </article>`
    )
    .join("");

  const picksHtml = (weekly.topPicks || [])
    .map(
      (p) => `
      <article class="pick-card">
        <div class="pick-meta"><span>${escapeHtml(p.source)}</span> &middot; <span>${escapeHtml(p.date || "")}</span></div>
        <h3><a href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(p.title)}</a></h3>
        <p>${escapeHtml(p.takeaway)}</p>
      </article>`
    )
    .join("");

  const weeklyWebHtml = `<!DOCTYPE html>
<html lang="${escapeHtml(locale.htmlLang)}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(ui.weeklyHeroTitle)} (${escapeHtml(weekSlug)}) — ${escapeHtml(ui.brandName)}</title>
  <meta name="theme-color" content="#111827" />
  <link rel="manifest" href="manifest.json" />
  <link rel="icon" type="image/svg+xml" href="icon.svg" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600&family=Noto+Sans+JP:wght@400;500;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet" />
  <style>
    :root { --bg:#faf9f6; --surface:#fff; --surface-muted:#f3f2ee; --text:#111827; --text-secondary:#374151; --text-muted:#52525b; --border:#e5e5e0; --accent:#1d4ed8; --accent-soft:#eff6ff; }
    [data-theme="dark"] { --bg:#0b0f17; --surface:#131926; --surface-muted:#1b2334; --text:#f1f5f9; --text-secondary:#cbd5e1; --text-muted:#94a3b8; --border:#232d42; --accent:#60a5fa; --accent-soft:rgba(96,165,250,0.14); }
    * { box-sizing:border-box; }
    body { margin:0; background:var(--bg); color:var(--text); font-family:"Plus Jakarta Sans","Noto Sans JP",-apple-system,sans-serif; line-height:1.74; }
    a { color:inherit; text-decoration:none; }
    .container { max-width:880px; margin:0 auto; padding:24px 24px 72px; }
    .header { display:flex; justify-content:space-between; align-items:center; gap:12px; padding-bottom:18px; border-bottom:1px solid var(--border); margin-bottom:28px; }
    .nav { display:flex; gap:8px; }
    .btn { display:inline-flex; align-items:center; gap:6px; font-size:13px; font-weight:600; padding:7px 12px; border:1px solid var(--border); border-radius:8px; background:var(--surface); color:var(--text-secondary); }
    h1 { margin:0 0 12px; font-size:clamp(24px,3vw,30px); font-weight:800; letter-spacing:-0.02em; }
    .week-tag { font-family:"JetBrains Mono",monospace; font-size:13px; font-weight:600; color:var(--accent); }
    .intro { margin:0 0 32px; max-width:68ch; font-size:15.5px; color:var(--text-secondary); }
    h2 { margin:32px 0 16px; font-size:19px; font-weight:800; }
    .trend-card, .pick-card { background:var(--surface); border:1px solid var(--border); border-radius:12px; padding:20px; margin-bottom:14px; }
    .trend-card h3, .pick-card h3 { margin:0 0 8px; font-size:16.5px; font-weight:700; line-height:1.45; }
    .pick-card h3 a:hover { color:var(--accent); text-decoration:underline; }
    .trend-card p, .pick-card p { margin:0; font-size:14.5px; color:var(--text-secondary); }
    .trend-sources { margin-top:12px; display:flex; flex-direction:column; gap:6px; padding-top:10px; border-top:1px solid var(--border); }
    .trend-sources a { font-size:13px; font-weight:600; color:var(--accent); }
    .pick-meta { font-family:"JetBrains Mono",monospace; font-size:12px; color:var(--text-muted); margin-bottom:6px; }
  </style>
</head>
<body>
  <div class="container">
    <header class="header">
      <span class="week-tag">${escapeHtml(weekSlug)}</span>
      <nav class="nav">
        <a class="btn" href="index.html">${ICONS.arrowLeft}<span>${escapeHtml(ui.latestLink)}</span></a>
        <a class="btn" href="archive.html">${ICONS.archive}<span>${escapeHtml(ui.archiveLink)}</span></a>
      </nav>
    </header>
    <h1>${escapeHtml(ui.weeklyHeroTitle)}</h1>
    <p class="intro">${escapeHtml(weekly.weeklyIntro)}</p>
    ${trendsHtml ? `<h2>${escapeHtml(ui.weeklyTrendsTitle)}</h2>${trendsHtml}` : ""}
    <h2>${escapeHtml(ui.weeklyTopPicksTitle)}</h2>
    ${picksHtml}
  </div>
  <script>
    const saved = localStorage.getItem("daily-it-theme");
    if (saved === "dark" || (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
      document.documentElement.setAttribute("data-theme", "dark");
    }
  </script>
</body>
</html>`;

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
  fs.writeFileSync(path.join(docsDir, "archive.html"), renderArchiveHtml(archiveEntries, latestDaily, locale), "utf8");

  const weeklyWebUrl = siteBaseUrl ? `${siteBaseUrl}/${weeklyFileName}` : "";
  const weeklyEmailHtml = `<!DOCTYPE html>
<html lang="${escapeHtml(locale.htmlLang)}">
<body style="margin:0;padding:0;background:#f3f2ee;font-family:-apple-system,BlinkMacSystemFont,'Hiragino Kaku Gothic ProN','Noto Sans JP',sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f3f2ee;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="660" cellspacing="0" cellpadding="0" style="max-width:660px;width:100%;background:#fff;border-radius:14px;overflow:hidden;border:1px solid #e5e5e0;">
        <tr><td style="background:#111827;padding:28px;color:#fff;">
          <div style="font-size:12px;font-weight:700;color:#93c5fd;margin-bottom:8px;">WEEKLY IT RECAP &middot; ${escapeHtml(weekSlug)}</div>
          <h1 style="margin:0 0 12px;font-size:22px;color:#fff;">${escapeHtml(ui.weeklyHeroTitle)}</h1>
          <p style="margin:0;font-size:14px;line-height:1.68;color:#d1d5db;">${escapeHtml(weekly.weeklyIntro)}</p>
          ${weeklyWebUrl ? `<p style="margin:18px 0 0;"><a href="${escapeHtml(weeklyWebUrl)}" style="display:inline-block;background:#2563eb;color:#fff;font-size:14px;font-weight:700;text-decoration:none;padding:11px 20px;border-radius:8px;">${escapeHtml(ui.openWebReport)} &rarr;</a></p>` : ""}
        </td></tr>
        ${
          (weekly.trends || []).length
            ? `<tr><td style="padding:24px 28px 8px;">
                <h2 style="margin:0 0 14px;font-size:16px;color:#111827;">${escapeHtml(ui.weeklyTrendsTitle)}</h2>
                ${weekly.trends
                  .map(
                    (t) => `<div style="background:#faf9f6;border:1px solid #e5e5e0;border-radius:10px;padding:14px 16px;margin-bottom:10px;">
                      <div style="font-size:15px;font-weight:700;color:#111827;margin-bottom:6px;">${escapeHtml(t.theme)}</div>
                      <div style="font-size:13.5px;color:#374151;line-height:1.65;">${escapeHtml(t.analysis)}</div>
                    </div>`
                  )
                  .join("")}
              </td></tr>`
            : ""
        }
        <tr><td style="padding:18px 28px 24px;">
          <h2 style="margin:0 0 14px;font-size:16px;color:#111827;">${escapeHtml(ui.weeklyTopPicksTitle)}</h2>
          ${(weekly.topPicks || [])
            .map(
              (p) => `<div style="border-bottom:1px solid #f1f1ec;padding:10px 0 12px;">
                <div style="font-size:11.5px;color:#52525b;margin-bottom:4px;">${escapeHtml(p.source)} &middot; ${escapeHtml(p.date || "")}</div>
                <div style="font-size:15px;font-weight:700;margin-bottom:4px;"><a href="${escapeHtml(p.url)}" style="color:#111827;text-decoration:none;">${escapeHtml(p.title)}</a></div>
                <div style="font-size:13.5px;color:#374151;line-height:1.65;">${escapeHtml(p.takeaway)}</div>
              </div>`
            )
            .join("")}
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  const weeklyEmailText = [
    `${ui.weeklyHeroTitle} (${weekSlug})`,
    weeklyWebUrl ? `${ui.openWebReport}: ${weeklyWebUrl}` : "",
    "",
    weekly.weeklyIntro,
    "",
    ...(weekly.topPicks || []).map((p) => `- ${p.title} [${p.source}]\n  ${p.takeaway}\n  ${p.url}`),
  ].join("\n");

  return {
    weeklyFilePath,
    weeklyWebUrl,
    emailHtml: weeklyEmailHtml,
    emailText: weeklyEmailText,
  };
}
