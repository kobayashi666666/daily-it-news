import fs from "node:fs";
import path from "node:path";

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatJstTime(isoStr) {
  try {
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return "";
    return new Intl.DateTimeFormat("ja-JP", {
      timeZone: "Asia/Tokyo",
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

function groupByCategory(items, categories) {
  const map = new Map(categories.map((c) => [c.id, []]));
  for (const item of items) {
    if (!map.has(item.category)) {
      map.set(item.category, []);
    }
    map.get(item.category).push(item);
  }
  return categories
    .map((cat) => ({
      ...cat,
      items: map.get(cat.id) || [],
    }))
    .filter((group) => group.items.length > 0);
}

/**
 * Scan existing YYYY-MM-DD.html files in docsDir to build a permanent archive index.
 */
function listArchiveDates(docsDir) {
  if (!fs.existsSync(docsDir)) return [];
  const files = fs.readdirSync(docsDir);
  const datePattern = /^(\d{4}-\d{2}-\d{2})\.html$/;
  return files
    .map((f) => {
      const m = f.match(datePattern);
      return m ? m[1] : null;
    })
    .filter(Boolean)
    .sort((a, b) => (a < b ? 1 : -1));
}

function renderWebReportHtml({ dateInfo, digest, grouped, fetchStats, isIndex }) {
  const modeBadge =
    digest.mode === "ai"
      ? `AI 要約 (${escapeHtml(digest.modelUsed)})`
      : "RSS 一次情報モード";

  const fallbackBanner =
    digest.mode === "fallback"
      ? `<div class="notice-banner">
          <strong>お知らせ:</strong> ${escapeHtml(digest.fallbackReason || "AI要約を一時スキップし、一次情報ソースをそのまま掲載しています。")}
        </div>`
      : "";

  const highlightsHtml = digest.highlights.length
    ? `<section class="highlights-section" aria-label="本日のハイライト">
        <div class="section-header">
          <h2>本日のハイライト</h2>
          <span class="section-meta">TOP ${digest.highlights.length}</span>
        </div>
        <div class="highlights-grid">
          ${digest.highlights
            .map(
              (hl, idx) => `
            <article class="highlight-card">
              <div class="highlight-top">
                <span class="hl-num">0${idx + 1}</span>
                <span class="source-pill">${escapeHtml(hl.source)}</span>
                <span class="region-tag region-${escapeHtml(hl.region.toLowerCase())}">${escapeHtml(hl.region)}</span>
              </div>
              <h3><a href="${escapeHtml(hl.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(hl.headline_ja)}</a></h3>
              <p>${escapeHtml(hl.reason_ja)}</p>
            </article>`
            )
            .join("")}
        </div>
      </section>`
    : "";

  const filterButtonsHtml = grouped
    .map(
      (g) =>
        `<button class="filter-btn" data-cat="${escapeHtml(g.id)}" style="--cat-accent:${escapeHtml(g.accent)}">${escapeHtml(g.short_ja)} <span class="count">${g.items.length}</span></button>`
    )
    .join("");

  const categoriesHtml = grouped
    .map(
      (group) => `
      <section class="category-section" id="cat-${escapeHtml(group.id)}" data-cat="${escapeHtml(group.id)}">
        <div class="category-header" style="--cat-accent:${escapeHtml(group.accent)}">
          <span class="cat-bar"></span>
          <h2>${escapeHtml(group.name_ja)}</h2>
          <span class="cat-count">${group.items.length} 件</span>
        </div>
        <div class="cards-list">
          ${group.items
            .map(
              (item) => `
            <article class="news-card">
              <div class="card-meta">
                <span class="source-pill" style="--pill-accent:${escapeHtml(group.accent)};--pill-bg:${escapeHtml(group.bg_soft)}">${escapeHtml(item.source)}</span>
                <span class="region-tag region-${escapeHtml(item.region.toLowerCase())}">${escapeHtml(item.region)}</span>
                <time class="pub-time">${escapeHtml(formatJstTime(item.publishedAt))} JST</time>
              </div>
              <h3 class="news-title">
                <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.title_ja)}</a>
              </h3>
              <p class="news-summary">${escapeHtml(item.summary_ja)}</p>
              <div class="card-footer">
                <a class="read-more" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">元記事を読む ↗</a>
              </div>
            </article>`
            )
            .join("")}
        </div>
      </section>`
    )
    .join("");

  const permalinkHref = `${escapeHtml(dateInfo.dateSlug)}.html`;

  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Daily IT News — ${escapeHtml(dateInfo.dateLabelJa)}</title>
  <style>
    :root {
      --bg: #f8fafc;
      --surface: #ffffff;
      --surface-subtle: #f1f5f9;
      --text: #0f172a;
      --text-muted: #475569;
      --border: #e2e8f0;
      --accent: #2563eb;
      --accent-soft: #eff6ff;
      --shadow: 0 1px 3px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04);
      --radius: 14px;
    }
    [data-theme="dark"] {
      --bg: #0b1120;
      --surface: #111827;
      --surface-subtle: #1e293b;
      --text: #f1f5f9;
      --text-muted: #94a3b8;
      --border: #1f2937;
      --accent: #60a5fa;
      --accent-soft: rgba(96, 165, 250, 0.14);
      --shadow: 0 1px 3px rgba(0, 0, 0, 0.35);
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Inter", "Hiragino Kaku Gothic ProN", "Hiragino Sans", "Noto Sans JP", "Yu Gothic", sans-serif;
      line-height: 1.72;
      -webkit-font-smoothing: antialiased;
    }
    a { color: inherit; text-decoration: none; }
    .container {
      max-width: 960px;
      margin: 0 auto;
      padding: 28px 20px 64px;
    }
    .topbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding-bottom: 18px;
      border-bottom: 1px solid var(--border);
      margin-bottom: 24px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .brand-mark {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      background: linear-gradient(135deg, #2563eb, #0891b2);
      color: #fff;
      font-weight: 800;
      font-size: 15px;
      display: grid;
      place-items: center;
      letter-spacing: -0.02em;
    }
    .brand-title {
      font-size: 18px;
      font-weight: 800;
      letter-spacing: -0.02em;
    }
    .nav-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .nav-link, .theme-btn {
      font-size: 13px;
      font-weight: 600;
      padding: 7px 12px;
      border-radius: 9px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      cursor: pointer;
      transition: background 0.15s, border-color 0.15s;
    }
    .nav-link:hover, .theme-btn:hover {
      border-color: var(--accent);
      color: var(--accent);
    }
    .hero {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 26px 28px;
      box-shadow: var(--shadow);
      margin-bottom: 24px;
    }
    .hero-date {
      font-size: 13px;
      font-weight: 700;
      color: var(--accent);
      letter-spacing: 0.04em;
      text-transform: uppercase;
      margin-bottom: 6px;
    }
    .hero h1 {
      margin: 0 0 12px;
      font-size: clamp(22px, 3vw, 28px);
      line-height: 1.3;
      letter-spacing: -0.02em;
    }
    .hero-intro {
      margin: 0 0 16px;
      color: var(--text-muted);
      font-size: 15px;
    }
    .hero-stats {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      font-size: 12px;
      color: var(--text-muted);
    }
    .stat-chip {
      background: var(--surface-subtle);
      padding: 4px 10px;
      border-radius: 999px;
      font-weight: 600;
    }
    .notice-banner {
      background: #fffbeb;
      color: #92400e;
      border: 1px solid #fde68a;
      border-radius: 12px;
      padding: 12px 16px;
      font-size: 13px;
      margin-bottom: 22px;
    }
    [data-theme="dark"] .notice-banner {
      background: rgba(217, 119, 6, 0.15);
      color: #fcd34d;
      border-color: rgba(217, 119, 6, 0.35);
    }
    .highlights-section {
      margin-bottom: 28px;
    }
    .section-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 14px;
    }
    .section-header h2 {
      margin: 0;
      font-size: 18px;
      font-weight: 800;
    }
    .section-meta {
      font-size: 12px;
      font-weight: 700;
      color: var(--accent);
      background: var(--accent-soft);
      padding: 3px 10px;
      border-radius: 999px;
    }
    .highlights-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 14px;
    }
    .highlight-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-top: 3px solid var(--accent);
      border-radius: var(--radius);
      padding: 18px;
      box-shadow: var(--shadow);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .highlight-top {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .hl-num {
      font-size: 12px;
      font-weight: 800;
      color: var(--accent);
    }
    .highlight-card h3 {
      margin: 0;
      font-size: 15.5px;
      line-height: 1.45;
    }
    .highlight-card h3 a:hover {
      color: var(--accent);
      text-decoration: underline;
    }
    .highlight-card p {
      margin: 0;
      font-size: 13.5px;
      color: var(--text-muted);
    }
    .filter-bar {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 24px;
      position: sticky;
      top: 0;
      z-index: 10;
      background: var(--bg);
      padding: 10px 0;
    }
    .filter-btn {
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      font-size: 13px;
      font-weight: 600;
      padding: 6px 12px;
      border-radius: 999px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: all 0.15s;
    }
    .filter-btn .count {
      font-size: 11px;
      opacity: 0.75;
    }
    .filter-btn.active {
      background: var(--accent);
      border-color: var(--accent);
      color: #ffffff;
    }
    .category-section {
      margin-bottom: 32px;
    }
    .category-header {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 14px;
    }
    .cat-bar {
      width: 5px;
      height: 22px;
      border-radius: 4px;
      background: var(--cat-accent, var(--accent));
    }
    .category-header h2 {
      margin: 0;
      font-size: 18px;
      font-weight: 800;
    }
    .cat-count {
      font-size: 12px;
      color: var(--text-muted);
      font-weight: 600;
    }
    .cards-list {
      display: grid;
      gap: 12px;
    }
    .news-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 18px 20px;
      box-shadow: var(--shadow);
      transition: border-color 0.15s, transform 0.15s;
    }
    .news-card:hover {
      border-color: var(--accent);
    }
    .card-meta {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 8px;
      font-size: 12px;
    }
    .source-pill {
      font-weight: 700;
      font-size: 11.5px;
      padding: 2px 9px;
      border-radius: 999px;
      background: var(--pill-bg, var(--accent-soft));
      color: var(--pill-accent, var(--accent));
    }
    [data-theme="dark"] .source-pill {
      background: var(--surface-subtle);
      color: #93c5fd;
    }
    .region-tag {
      font-size: 11px;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 6px;
      background: var(--surface-subtle);
      color: var(--text-muted);
    }
    .pub-time {
      color: var(--text-muted);
      margin-left: auto;
      font-variant-numeric: tabular-nums;
    }
    .news-title {
      margin: 0 0 8px;
      font-size: 16.5px;
      line-height: 1.45;
      font-weight: 700;
    }
    .news-title a:hover {
      color: var(--accent);
      text-decoration: underline;
    }
    .news-summary {
      margin: 0 0 10px;
      font-size: 14px;
      color: var(--text-muted);
    }
    .card-footer {
      display: flex;
      justify-content: flex-end;
    }
    .read-more {
      font-size: 13px;
      font-weight: 700;
      color: var(--accent);
    }
    .read-more:hover {
      text-decoration: underline;
    }
    .page-footer {
      margin-top: 48px;
      padding-top: 20px;
      border-top: 1px solid var(--border);
      font-size: 12.5px;
      color: var(--text-muted);
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 10px;
    }
    @media (max-width: 600px) {
      .hero { padding: 20px 18px; }
      .news-card { padding: 15px 16px; }
      .pub-time { margin-left: 0; }
    }
  </style>
</head>
<body>
  <div class="container">
    <header class="topbar">
      <a class="brand" href="index.html">
        <span class="brand-mark">IT</span>
        <span class="brand-title">Daily IT News</span>
      </a>
      <nav class="nav-actions">
        ${isIndex ? `<a class="nav-link" href="${permalinkHref}">固定リンク (${escapeHtml(dateInfo.dateSlug)})</a>` : `<a class="nav-link" href="index.html">最新号へ</a>`}
        <a class="nav-link" href="archive.html">アーカイブ一覧</a>
        <button class="theme-btn" id="themeToggle" type="button">🌓 テーマ切替</button>
      </nav>
    </header>

    <section class="hero">
      <div class="hero-date">${escapeHtml(dateInfo.dateLabelJa)}</div>
      <h1>グローバル IT・テクノロジー デイリーダイジェスト</h1>
      <p class="hero-intro">${escapeHtml(digest.editorialIntroJa)}</p>
      <div class="hero-stats">
        <span class="stat-chip">📰 厳選 ${digest.items.length} 件</span>
        <span class="stat-chip">🌐 取得ソース ${fetchStats.succeededFeeds}/${fetchStats.totalFeeds}</span>
        <span class="stat-chip">✨ ${modeBadge}</span>
        <span class="stat-chip">🕒 生成 ${escapeHtml(dateInfo.generatedTimeJa)}</span>
      </div>
    </section>

    ${fallbackBanner}
    ${highlightsHtml}

    <div class="filter-bar" role="tablist" aria-label="カテゴリフィルター">
      <button class="filter-btn active" data-cat="all">すべて <span class="count">${digest.items.length}</span></button>
      ${filterButtonsHtml}
    </div>

    <main>
      ${categoriesHtml || '<p style="color:var(--text-muted)">本日の記事はありません。</p>'}
    </main>

    <footer class="page-footer">
      <span>すべての記事URL・媒体名は公式RSS/一次情報ソースから直接取得しています。</span>
      <span><a href="archive.html" style="color:var(--accent);font-weight:600;">過去のレポート一覧を見る →</a></span>
    </footer>
  </div>

  <script>
    (function () {
      const root = document.documentElement;
      const saved = localStorage.getItem("daily-it-theme");
      if (saved === "dark" || (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
        root.setAttribute("data-theme", "dark");
      }
      document.getElementById("themeToggle").addEventListener("click", () => {
        const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        root.setAttribute("data-theme", next);
        localStorage.setItem("daily-it-theme", next);
      });

      const buttons = document.querySelectorAll(".filter-btn");
      const sections = document.querySelectorAll(".category-section");
      buttons.forEach((btn) => {
        btn.addEventListener("click", () => {
          buttons.forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          const cat = btn.getAttribute("data-cat");
          sections.forEach((sec) => {
            sec.style.display = cat === "all" || sec.getAttribute("data-cat") === cat ? "" : "none";
          });
        });
      });
    })();
  </script>
</body>
</html>`;
}

function renderArchiveHtml(dates, latestDateSlug) {
  const listHtml = dates
    .map(
      (slug, idx) => `
      <a class="archive-item" href="${escapeHtml(slug)}.html">
        <span class="archive-date">${escapeHtml(slug)}</span>
        <span class="archive-badge">${idx === 0 ? "最新号" : "アーカイブ"}</span>
        <span class="archive-arrow">開く →</span>
      </a>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>アーカイブ一覧 — Daily IT News</title>
  <style>
    body {
      margin: 0;
      background: #f8fafc;
      color: #0f172a;
      font-family: -apple-system, BlinkMacSystemFont, "Inter", "Hiragino Kaku Gothic ProN", "Noto Sans JP", sans-serif;
      line-height: 1.7;
    }
    .container { max-width: 760px; margin: 0 auto; padding: 32px 20px 64px; }
    .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; border-bottom: 1px solid #e2e8f0; padding-bottom: 16px; }
    h1 { margin: 0; font-size: 22px; }
    .back-link { font-size: 13px; font-weight: 700; color: #2563eb; text-decoration: none; }
    .archive-list { display: grid; gap: 10px; }
    .archive-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 14px 18px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      text-decoration: none;
      color: #0f172a;
      font-weight: 600;
    }
    .archive-item:hover { border-color: #2563eb; color: #2563eb; }
    .archive-date { font-variant-numeric: tabular-nums; font-size: 16px; }
    .archive-badge {
      font-size: 11px;
      padding: 2px 8px;
      border-radius: 999px;
      background: #eff6ff;
      color: #2563eb;
    }
    .archive-arrow { margin-left: auto; font-size: 13px; color: #64748b; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>📚 Daily IT News アーカイブ一覧</h1>
      <a class="back-link" href="${escapeHtml(latestDateSlug || "index")}.html">← 最新号へ戻る</a>
    </div>
    <p style="color:#475569;font-size:14px;margin-bottom:20px;">
      過去に配信されたデイリーITダイジェスト（全 ${dates.length} 号）をいつでも閲覧できます。
    </p>
    <div class="archive-list">
      ${listHtml || "<p>まだアーカイブがありません。</p>"}
    </div>
  </div>
</body>
</html>`;
}

/**
 * Render Gmail-compatible HTML email (inline styles only, table-based outer container)
 * featuring both the prominent GitHub Pages link AND full in-email Japanese summary.
 */
function renderEmailHtml({ dateInfo, digest, grouped, dailyWebUrl, archiveWebUrl }) {
  const ctaBlock = dailyWebUrl
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:18px 0 4px;">
        <tr>
          <td>
            <a href="${escapeHtml(dailyWebUrl)}" target="_blank" style="display:inline-block;background:#2563eb;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;padding:11px 20px;border-radius:8px;">
              🌐 ブラウザで完全版レポートを開く（HTML）
            </a>
            ${
              archiveWebUrl
                ? `<a href="${escapeHtml(archiveWebUrl)}" target="_blank" style="display:inline-block;margin-left:10px;color:#2563eb;font-size:13px;font-weight:600;text-decoration:underline;">過去のアーカイブ一覧</a>`
                : ""
            }
          </td>
        </tr>
      </table>`
    : "";

  const highlightsRows = digest.highlights.length
    ? `<tr>
        <td style="padding:20px 24px 8px;">
          <h2 style="margin:0 0 12px;font-size:16px;color:#0f172a;border-left:4px solid #2563eb;padding-left:10px;">
            本日のハイライト（TOP ${digest.highlights.length}）
          </h2>
          ${digest.highlights
            .map(
              (hl, i) => `
            <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px 14px;margin-bottom:10px;">
              <div style="font-size:11px;font-weight:700;color:#2563eb;margin-bottom:4px;">
                #0${i + 1} ・ ${escapeHtml(hl.source)} (${escapeHtml(hl.region)})
              </div>
              <div style="font-size:14.5px;font-weight:700;line-height:1.45;margin-bottom:4px;">
                <a href="${escapeHtml(hl.url)}" target="_blank" style="color:#0f172a;text-decoration:none;">${escapeHtml(hl.headline_ja)}</a>
              </div>
              <div style="font-size:13px;color:#475569;line-height:1.6;">
                ${escapeHtml(hl.reason_ja)}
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
        <td style="padding:14px 24px 6px;">
          <h2 style="margin:0 0 12px;font-size:15.5px;color:#0f172a;border-left:4px solid ${escapeHtml(group.accent)};padding-left:10px;">
            ${escapeHtml(group.name_ja)} <span style="font-size:12px;color:#64748b;font-weight:600;">(${group.items.length}件)</span>
          </h2>
          ${group.items
            .map(
              (item) => `
            <div style="border-bottom:1px solid #f1f5f9;padding:10px 0 12px;">
              <div style="font-size:11.5px;color:#64748b;margin-bottom:4px;">
                <span style="display:inline-block;background:${escapeHtml(group.bg_soft)};color:${escapeHtml(group.accent)};font-weight:700;padding:1px 8px;border-radius:999px;margin-right:6px;">${escapeHtml(item.source)}</span>
                <span>${escapeHtml(item.region)}</span> ・ <span>${escapeHtml(formatJstTime(item.publishedAt))} JST</span>
              </div>
              <div style="font-size:14.5px;font-weight:700;line-height:1.45;margin-bottom:5px;">
                <a href="${escapeHtml(item.url)}" target="_blank" style="color:#0f172a;text-decoration:none;">${escapeHtml(item.title_ja)}</a>
              </div>
              <div style="font-size:13px;color:#475569;line-height:1.65;margin-bottom:5px;">
                ${escapeHtml(item.summary_ja)}
              </div>
              <div>
                <a href="${escapeHtml(item.url)}" target="_blank" style="font-size:12.5px;font-weight:700;color:#2563eb;text-decoration:none;">元記事を読む ↗</a>
              </div>
            </div>`
            )
            .join("")}
        </td>
      </tr>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Daily IT News ${escapeHtml(dateInfo.dateSlug)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Hiragino Kaku Gothic ProN','Noto Sans JP',sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f1f5f9;padding:20px 10px;">
    <tr>
      <td align="center">
        <table role="presentation" width="660" cellspacing="0" cellpadding="0" style="max-width:660px;width:100%;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e2e8f0;">
          <tr>
            <td style="background:#0f172a;padding:24px 24px 22px;color:#ffffff;">
              <div style="font-size:12px;font-weight:700;color:#60a5fa;letter-spacing:0.06em;margin-bottom:6px;">
                DAILY IT NEWS DIGEST ・ ${escapeHtml(dateInfo.dateLabelJa)}
              </div>
              <h1 style="margin:0 0 10px;font-size:21px;line-height:1.35;color:#ffffff;">
                グローバルIT業界 デイリーニュースまとめ
              </h1>
              <p style="margin:0;font-size:13.5px;line-height:1.65;color:#cbd5e1;">
                ${escapeHtml(digest.editorialIntroJa)}
              </p>
              ${ctaBlock}
            </td>
          </tr>
          ${highlightsRows}
          ${categoryRows}
          <tr>
            <td style="padding:18px 24px 22px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;line-height:1.6;">
              ※ 本メール内のすべての記事リンク・媒体名は公式RSS/一次情報ソースから直接取得しています。<br />
              ${
                dailyWebUrl
                  ? `※ 当日レポート固定URL: <a href="${escapeHtml(dailyWebUrl)}" style="color:#2563eb;">${escapeHtml(dailyWebUrl)}</a>`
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

function renderPlainText({ dateInfo, digest, grouped, dailyWebUrl }) {
  const lines = [
    `Daily IT News — ${dateInfo.dateLabelJa}`,
    dailyWebUrl ? `Web版レポート: ${dailyWebUrl}` : "",
    "",
    digest.editorialIntroJa,
    "",
  ];
  for (const group of grouped) {
    lines.push(`=== ${group.name_ja} ===`);
    for (const item of group.items) {
      lines.push(`- ${item.title_ja} [${item.source}]`);
      lines.push(`  ${item.summary_ja}`);
      lines.push(`  ${item.url}`);
    }
    lines.push("");
  }
  return lines.filter((l) => l !== undefined).join("\n");
}

export function renderAllOutputs({
  docsDir,
  dateInfo,
  config,
  digest,
  fetchStats,
  siteBaseUrl,
}) {
  fs.mkdirSync(docsDir, { recursive: true });

  const grouped = groupByCategory(digest.items, config.categories);

  const dailyFileName = `${dateInfo.dateSlug}.html`;
  const dailyFilePath = path.join(docsDir, dailyFileName);
  const indexFilePath = path.join(docsDir, "index.html");
  const archiveFilePath = path.join(docsDir, "archive.html");

  const dailyHtml = renderWebReportHtml({
    dateInfo,
    digest,
    grouped,
    fetchStats,
    isIndex: false,
  });
  const indexHtml = renderWebReportHtml({
    dateInfo,
    digest,
    grouped,
    fetchStats,
    isIndex: true,
  });

  fs.writeFileSync(dailyFilePath, dailyHtml, "utf8");
  fs.writeFileSync(indexFilePath, indexHtml, "utf8");

  const archiveDates = listArchiveDates(docsDir);
  const archiveHtml = renderArchiveHtml(archiveDates, dateInfo.dateSlug);
  fs.writeFileSync(archiveFilePath, archiveHtml, "utf8");

  const dailyWebUrl = siteBaseUrl ? `${siteBaseUrl}/${dailyFileName}` : "";
  const archiveWebUrl = siteBaseUrl ? `${siteBaseUrl}/archive.html` : "";

  const emailHtml = renderEmailHtml({
    dateInfo,
    digest,
    grouped,
    dailyWebUrl,
    archiveWebUrl,
  });
  const emailText = renderPlainText({
    dateInfo,
    digest,
    grouped,
    dailyWebUrl,
  });

  return {
    dailyFilePath,
    indexFilePath,
    archiveFilePath,
    dailyWebUrl,
    emailHtml,
    emailText,
  };
}
