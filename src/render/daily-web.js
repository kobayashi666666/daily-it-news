import {
  ICONS,
  SHARED_THEME_CSS,
  escapeHtml,
  formatPubTime,
  estimateReadingMinutes,
} from "./utils.js";

/**
 * Render the daily editorial web report HTML with read tracking, bookmark Markdown export,
 * keyboard shortcuts (j/k/o/b/r///t/?), and responsive mobile controls.
 */
export function renderDailyWebHtml({ dateInfo, digest, grouped, fetchStats, locale }) {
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
              const hasWatchlist =
                Array.isArray(item.watchlistMatches) && item.watchlistMatches.length > 0;
              const searchBlob = `${item.title} ${item.originalTitle || ""} ${item.summary} ${item.source} ${item.region} ${(item.watchlistMatches || []).join(" ")} ${item.impactTag || ""}`.toLowerCase();
              return `
            <article
              class="article-card${hasWatchlist ? " is-watched" : ""}"
              data-search="${escapeHtml(searchBlob)}"
              data-url="${escapeHtml(item.url)}"
              data-title="${escapeHtml(item.title)}"
              data-source="${escapeHtml(item.source)}"
              data-summary="${escapeHtml(item.summary)}"
            >
              <div class="meta-row">
                <span class="source-badge" style="--badge-color:${escapeHtml(group.accent)};--badge-bg:${escapeHtml(group.bg_soft)}">${escapeHtml(item.source)}</span>
                <span class="region-badge">${escapeHtml(item.region)}</span>
                ${item.impactTag ? `<span class="impact-badge">${escapeHtml(item.impactTag)}</span>` : ""}
                ${hasWatchlist ? `<span class="watchlist-badge">${escapeHtml(ui.watchlistBadge)}: ${escapeHtml(item.watchlistMatches.slice(0, 3).join(", "))}</span>` : ""}
                <time class="time-stamp" datetime="${escapeHtml(item.publishedAt)}">${ICONS.clock}<span>${escapeHtml(formatPubTime(item.publishedAt, locale, dateInfo.timeZone))} ${escapeHtml(dateInfo.tzShort)}</span></time>
              </div>
              <h3 class="article-title">
                <a class="article-link" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.title)}</a>
              </h3>
              ${showOriginal ? `<p class="original-title">${escapeHtml(ui.originalTitleLabel)}: ${escapeHtml(item.originalTitle)}</p>` : ""}
              <p class="article-summary">${escapeHtml(item.summary)}</p>
              <div class="article-footer">
                <div class="article-actions">
                  <button
                    class="action-pill bookmark-btn"
                    type="button"
                    data-url="${escapeHtml(item.url)}"
                    data-label-add="${escapeHtml(ui.bookmarkAdd)}"
                    data-label-saved="${escapeHtml(ui.bookmarkSaved)}"
                    aria-pressed="false"
                  >
                    ${ICONS.bookmark}<span class="bm-label">${escapeHtml(ui.bookmarkAdd)}</span>
                  </button>
                  <button
                    class="action-pill read-toggle-btn"
                    type="button"
                    data-url="${escapeHtml(item.url)}"
                    data-label-unread="${escapeHtml(ui.markRead)}"
                    data-label-read="${escapeHtml(ui.markedRead)}"
                    aria-pressed="false"
                  >
                    ${ICONS.checkCircle}<span class="read-label">${escapeHtml(ui.markRead)}</span>
                  </button>
                  <button
                    class="action-pill copy-md-btn"
                    type="button"
                    data-label="${escapeHtml(ui.copyMarkdown)}"
                    data-copied="${escapeHtml(ui.copiedMarkdown)}"
                  >
                    ${ICONS.copy}<span class="copy-md-label">${escapeHtml(ui.copyMarkdown)}</span>
                  </button>
                </div>
                <a class="inline-action article-link" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">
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

  return `<!DOCTYPE html>
<html lang="${escapeHtml(locale.htmlLang)}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(ui.brandName)} — ${escapeHtml(dateInfo.dateLabel)}</title>
  <meta name="theme-color" content="#191816" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <link rel="manifest" href="manifest.json" />
  <link rel="icon" type="image/svg+xml" href="icon.svg" />
  <link rel="alternate" type="application/rss+xml" title="${escapeHtml(ui.brandName)} RSS" href="feed.xml" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600&family=Noto+Sans+JP:wght@400;500;700&family=Noto+Serif+JP:wght@600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet" />
  <style>
${SHARED_THEME_CSS}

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
      font-family: var(--font-serif);
      font-size: 17px;
      font-weight: 700;
      letter-spacing: -0.015em;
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
      font-family: var(--font-serif);
      font-size: clamp(26px, 3.4vw, 34px);
      font-weight: 700;
      line-height: 1.25;
      letter-spacing: -0.02em;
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
    .highlights-section { padding: 36px 0 8px; }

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
      transition: transform 200ms var(--ease-out), border-color 180ms var(--ease-out), box-shadow 200ms var(--ease-out);
    }

    .highlight-card:hover {
      transform: translateY(-2px);
      border-color: var(--accent-border);
      box-shadow: var(--shadow-md);
    }

    .highlight-card:hover .highlight-title a {
      color: var(--accent);
    }

    .highlight-title {
      margin: 0;
      font-family: var(--font-serif);
      font-size: 16.5px;
      font-weight: 700;
      line-height: 1.45;
      text-wrap: balance;
    }

    .highlight-title a:hover { color: var(--accent); text-decoration: underline; }

    .highlight-body {
      margin: 0;
      font-size: 14px;
      color: var(--text-secondary);
      line-height: 1.68;
      flex: 1;
    }

    /* Sticky Controls Bar */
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

    .controls-top-row {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .search-wrap {
      position: relative;
      display: flex;
      align-items: center;
      flex: 1;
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

    .search-input::placeholder { color: var(--text-muted); }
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

    .export-btn {
      display: none;
      align-items: center;
      gap: 6px;
      min-height: 42px;
      padding: 0 13px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--accent);
      background: var(--accent-soft);
      color: var(--accent);
      font-family: inherit;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
      transition: background 150ms var(--ease-out), color 150ms var(--ease-out);
    }
    .export-btn.visible { display: inline-flex; }
    .export-btn:hover { background: var(--accent); color: #ffffff; }

    .filter-row {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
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
      flex-shrink: 0;
      transition: background 150ms var(--ease-out), border-color 150ms var(--ease-out), color 150ms var(--ease-out);
    }

    .filter-chip:hover { border-color: var(--border-strong); color: var(--text); }
    .filter-chip.active { background: var(--text); border-color: var(--text); color: var(--bg); }

    .unread-toggle {
      margin-left: auto;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 34px;
      padding: 0 12px;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text-secondary);
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      flex-shrink: 0;
      transition: all 150ms var(--ease-out);
    }
    .unread-toggle:hover { border-color: var(--border-strong); color: var(--text); }
    .unread-toggle[aria-pressed="true"] {
      border-color: var(--accent);
      background: var(--accent-soft);
      color: var(--accent);
    }

    .chip-dot {
      width: 7px;
      height: 7px;
      border-radius: 999px;
      background: var(--cat-color, var(--accent));
    }

    .filter-chip.active .chip-dot { background: currentColor; }

    .chip-count {
      font-family: var(--font-mono);
      font-size: 11.5px;
      opacity: 0.72;
      font-variant-numeric: tabular-nums;
    }

    /* Category Sections & Article Cards */
    .category-section { padding-top: 40px; }

    .category-heading-row {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 16px;
    }

    .cat-dot { width: 10px; height: 10px; border-radius: 3px; flex-shrink: 0; }
    .category-heading-row h2 { margin: 0; font-size: 18px; font-weight: 800; letter-spacing: -0.015em; }

    .cat-count {
      margin-left: auto;
      font-family: var(--font-mono);
      font-size: 12px;
      color: var(--text-muted);
      font-variant-numeric: tabular-nums;
    }

    .articles-stack { display: grid; gap: 12px; }

    .article-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 20px 22px;
      box-shadow: var(--shadow-sm);
      transition: transform 200ms var(--ease-out), border-color 180ms var(--ease-out), box-shadow 200ms var(--ease-out), opacity 180ms var(--ease-out);
    }

    .article-card:hover {
      transform: translateY(-2px);
      border-color: var(--accent-border);
      box-shadow: var(--shadow-md);
    }

    .article-card:hover .article-title a {
      color: var(--accent);
    }

    .article-card.is-watched {
      background: color-mix(in srgb, var(--accent-soft) 35%, var(--surface));
      border-color: color-mix(in srgb, var(--accent) 32%, var(--border));
    }

    .article-card.is-read .article-title { opacity: 0.72; }
    .article-card.is-read .article-summary { opacity: 0.78; }

    .article-card.is-kb-focused {
      border-color: var(--accent);
      box-shadow: 0 0 0 3px var(--accent-soft), var(--shadow-md);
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
      color: var(--accent);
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
      background: var(--warn-bg);
      color: var(--warn-text);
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

    .article-title a:hover { color: var(--accent); text-decoration: underline; }

    .original-title {
      margin: 0 0 10px;
      font-size: 12.5px;
      color: var(--text-muted);
      line-height: 1.5;
    }

    .article-summary {
      margin: 0 0 14px;
      max-width: 68ch;
      font-size: var(--summary-size, 14.5px);
      color: var(--text-secondary);
      line-height: 1.75;
    }

    [data-font-size="compact"] { --summary-size: 13.5px; }
    [data-font-size="large"] { --summary-size: 16.5px; }
    [data-font-size="large"] .article-title { font-size: 19px; }
    [data-font-size="compact"] .article-title { font-size: 16px; }

    .article-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }

    .article-actions {
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }

    .action-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      min-height: 34px;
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

    .action-pill:hover {
      border-color: var(--border-strong);
      color: var(--text);
      background: var(--surface-muted);
    }

    .bookmark-btn[aria-pressed="true"] {
      border-color: var(--accent);
      background: var(--accent-soft);
      color: var(--accent);
    }

    .bookmark-btn[aria-pressed="true"] svg { fill: currentColor; }

    .read-toggle-btn[aria-pressed="true"] {
      border-color: var(--success);
      background: var(--success-soft);
      color: var(--success);
    }

    .inline-action {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 13px;
      font-weight: 700;
      color: var(--accent);
      min-height: 34px;
      padding: 2px 4px;
    }

    .inline-action:hover { color: var(--accent-hover); text-decoration: underline; }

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

    /* Non-intrusive Keyboard Shortcuts Popover */
    .shortcuts-popover {
      position: fixed;
      right: 24px;
      bottom: 24px;
      z-index: 60;
      width: min(320px, calc(100vw - 32px));
      background: var(--surface);
      border: 1px solid var(--border-strong);
      border-radius: var(--radius-md);
      padding: 16px 18px;
      box-shadow: var(--shadow-md);
      display: none;
    }
    .shortcuts-popover.visible { display: block; }
    .shortcuts-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 10px;
      font-size: 13.5px;
      font-weight: 800;
    }
    .shortcuts-close {
      border: none;
      background: transparent;
      color: var(--text-muted);
      cursor: pointer;
      display: inline-flex;
      padding: 4px;
      border-radius: 6px;
    }
    .shortcuts-close:hover { background: var(--surface-muted); color: var(--text); }
    .shortcuts-list {
      margin: 0;
      padding: 0;
      list-style: none;
      display: grid;
      gap: 7px;
      font-size: 12.5px;
      color: var(--text-secondary);
    }
    .shortcuts-list li {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    kbd {
      font-family: var(--font-mono);
      font-size: 11px;
      font-weight: 600;
      padding: 2px 6px;
      border-radius: 5px;
      border: 1px solid var(--border-strong);
      background: var(--surface-muted);
      color: var(--text);
    }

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
      .controls-top-row { flex-wrap: wrap; }
      .export-btn { width: 100%; justify-content: center; }
      .filter-row {
        flex-wrap: nowrap;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: none;
        padding-bottom: 2px;
      }
      .filter-row::-webkit-scrollbar { display: none; }
      .unread-toggle { margin-left: 0; }
      #shortcutsBtn { display: none; }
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
        <button class="nav-btn icon-btn" id="fontSizeToggle" type="button" aria-label="${escapeHtml(ui.fontSizeLabel)}" title="${escapeHtml(ui.fontSizeLabel)}">
          ${ICONS.typeSize}
        </button>
        <button class="nav-btn icon-btn" id="shortcutsBtn" type="button" aria-label="${escapeHtml(ui.shortcutsHint)}" title="${escapeHtml(ui.shortcutsHint)} (?)">
          ${ICONS.keyboard}
        </button>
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
      <div class="controls-top-row">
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
        <button
          id="exportBookmarksBtn"
          class="export-btn"
          type="button"
          data-slug="${escapeHtml(dateInfo.dateSlug)}"
          data-label="${escapeHtml(ui.exportMarkdown)}"
          data-done="${escapeHtml(ui.exportedMarkdown)}"
        >
          ${ICONS.download}<span class="export-label">${escapeHtml(ui.exportMarkdown)}</span>
        </button>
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
        <button class="unread-toggle" type="button" id="unreadToggleChip" aria-pressed="false">
          ${ICONS.checkCircle}<span>${escapeHtml(ui.unreadOnly)}</span>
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

  <aside class="shortcuts-popover" id="shortcutsPopover" role="dialog" aria-label="${escapeHtml(ui.shortcutsTitle)}">
    <div class="shortcuts-head">
      <span>${escapeHtml(ui.shortcutsTitle)}</span>
      <button class="shortcuts-close" id="shortcutsClose" type="button" aria-label="Close">${ICONS.clear}</button>
    </div>
    <ul class="shortcuts-list">
      <li><span>${escapeHtml(ui.shortcutNextPrev)}</span><span><kbd>j</kbd> / <kbd>k</kbd></span></li>
      <li><span>${escapeHtml(ui.shortcutOpen)}</span><span><kbd>o</kbd> / <kbd>Enter</kbd></span></li>
      <li><span>${escapeHtml(ui.shortcutBookmark)}</span><kbd>b</kbd></li>
      <li><span>${escapeHtml(ui.shortcutRead)}</span><kbd>r</kbd></li>
      <li><span>${escapeHtml(ui.shortcutSearch)}</span><kbd>/</kbd></li>
      <li><span>${escapeHtml(ui.shortcutTheme)}</span><kbd>t</kbd></li>
    </ul>
  </aside>

  <script>
    (function () {
      const root = document.documentElement;
      const savedTheme = localStorage.getItem("daily-it-theme");
      if (savedTheme === "dark" || (!savedTheme && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
        root.setAttribute("data-theme", "dark");
      }

      function toggleTheme() {
        const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        root.setAttribute("data-theme", next);
        localStorage.setItem("daily-it-theme", next);
      }

      document.getElementById("themeToggle").addEventListener("click", toggleTheme);

      // Reading font-size cycler (normal -> large -> compact)
      const fontSizes = ["normal", "large", "compact"];
      const savedSize = localStorage.getItem("daily-it-font-size") || "normal";
      if (savedSize !== "normal") root.setAttribute("data-font-size", savedSize);
      const fontSizeBtn = document.getElementById("fontSizeToggle");
      if (fontSizeBtn) {
        fontSizeBtn.addEventListener("click", () => {
          const cur = root.getAttribute("data-font-size") || "normal";
          const next = fontSizes[(fontSizes.indexOf(cur) + 1) % fontSizes.length];
          if (next === "normal") root.removeAttribute("data-font-size");
          else root.setAttribute("data-font-size", next);
          localStorage.setItem("daily-it-font-size", next);
        });
      }

      // Copy permanent date URL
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
            setTimeout(() => { labelEl.textContent = original; }, 1800);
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
      const allCards = Array.from(document.querySelectorAll(".article-card"));
      const searchInput = document.getElementById("searchInput");
      const searchClear = document.getElementById("searchClear");
      const emptySearchState = document.getElementById("emptySearchState");
      const bookmarkBtns = Array.from(document.querySelectorAll(".bookmark-btn"));
      const readBtns = Array.from(document.querySelectorAll(".read-toggle-btn"));
      const savedCountEl = document.getElementById("savedCount");
      const unreadToggle = document.getElementById("unreadToggleChip");
      const exportBtn = document.getElementById("exportBookmarksBtn");
      const shortcutsPopover = document.getElementById("shortcutsPopover");
      const shortcutsBtn = document.getElementById("shortcutsBtn");
      const shortcutsClose = document.getElementById("shortcutsClose");

      const BOOKMARK_KEY = "daily-it-bookmarks-v1";
      const READ_KEY = "daily-it-read-v1";
      let activeCat = "all";
      let unreadOnly = false;
      let focusedIdx = -1;

      function loadSet(key) {
        try {
          const arr = JSON.parse(localStorage.getItem(key) || "[]");
          return new Set(Array.isArray(arr) ? arr : []);
        } catch {
          return new Set();
        }
      }

      function saveSet(key, set, maxEntries = 600) {
        const arr = Array.from(set).slice(-maxEntries);
        localStorage.setItem(key, JSON.stringify(arr));
      }

      const bookmarks = loadSet(BOOKMARK_KEY);
      const readUrls = loadSet(READ_KEY);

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
        if (exportBtn) exportBtn.classList.toggle("visible", onPageCount > 0);
      }

      function syncReadUi() {
        allCards.forEach((card) => {
          const url = card.getAttribute("data-url");
          const isRead = readUrls.has(url);
          card.classList.toggle("is-read", isRead);
          const btn = card.querySelector(".read-toggle-btn");
          if (btn) {
            btn.setAttribute("aria-pressed", String(isRead));
            const label = btn.querySelector(".read-label");
            if (label) {
              label.textContent = isRead
                ? btn.getAttribute("data-label-read")
                : btn.getAttribute("data-label-unread");
            }
          }
        });
      }

      function toggleBookmark(url) {
        if (!url) return;
        if (bookmarks.has(url)) bookmarks.delete(url);
        else bookmarks.add(url);
        saveSet(BOOKMARK_KEY, bookmarks);
        syncBookmarksUi();
        if (activeCat === "saved") applyFilters();
      }

      function setRead(url, nextState) {
        if (!url) return;
        if (nextState) readUrls.add(url);
        else readUrls.delete(url);
        saveSet(READ_KEY, readUrls);
        syncReadUi();
        if (unreadOnly) applyFilters();
      }

      bookmarkBtns.forEach((btn) => {
        btn.addEventListener("click", () => toggleBookmark(btn.getAttribute("data-url")));
      });

      readBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          const url = btn.getAttribute("data-url");
          setRead(url, !readUrls.has(url));
        });
      });

      allCards.forEach((card) => {
        card.querySelectorAll(".article-link").forEach((link) => {
          link.addEventListener("click", () => setRead(card.getAttribute("data-url"), true));
        });
        const copyMdBtn = card.querySelector(".copy-md-btn");
        if (copyMdBtn) {
          copyMdBtn.addEventListener("click", async () => {
            const md = "- **[" + card.getAttribute("data-title") + "](" + card.getAttribute("data-url") + ")** (" + card.getAttribute("data-source") + ")\\n  - " + card.getAttribute("data-summary");
            try {
              await navigator.clipboard.writeText(md);
              const lbl = copyMdBtn.querySelector(".copy-md-label");
              const orig = copyMdBtn.getAttribute("data-label");
              lbl.textContent = copyMdBtn.getAttribute("data-copied");
              setTimeout(() => { lbl.textContent = orig; }, 1600);
            } catch {}
          });
        }
      });

      if (exportBtn) {
        exportBtn.addEventListener("click", async () => {
          const savedCards = allCards.filter((c) => bookmarks.has(c.getAttribute("data-url")));
          if (!savedCards.length) return;
          const slug = exportBtn.getAttribute("data-slug") || "digest";
          const lines = ["# Daily IT News Saved (" + slug + ")", ""];
          savedCards.forEach((c) => {
            lines.push("- **[" + c.getAttribute("data-title") + "](" + c.getAttribute("data-url") + ")** (" + c.getAttribute("data-source") + ")");
            lines.push("  - " + c.getAttribute("data-summary"));
          });
          const md = lines.join("\\n") + "\\n";
          try { await navigator.clipboard.writeText(md); } catch {}
          const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
          const dl = document.createElement("a");
          dl.href = URL.createObjectURL(blob);
          dl.download = "daily-it-news-saved-" + slug + ".md";
          dl.click();
          setTimeout(() => URL.revokeObjectURL(dl.href), 1500);
          const labelEl = exportBtn.querySelector(".export-label");
          const orig = exportBtn.getAttribute("data-label");
          labelEl.textContent = exportBtn.getAttribute("data-done");
          setTimeout(() => { labelEl.textContent = orig; }, 1800);
        });
      }

      function getVisibleCards() {
        return allCards.filter((c) => c.style.display !== "none" && c.closest(".category-section").style.display !== "none");
      }

      function setFocusIndex(nextIdx) {
        const visible = getVisibleCards();
        allCards.forEach((c) => c.classList.remove("is-kb-focused"));
        if (!visible.length) {
          focusedIdx = -1;
          return;
        }
        focusedIdx = Math.max(0, Math.min(nextIdx, visible.length - 1));
        const target = visible[focusedIdx];
        target.classList.add("is-kb-focused");
        target.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }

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
            const url = card.getAttribute("data-url");
            const savedMatch = activeCat !== "saved" || bookmarks.has(url);
            const unreadMatch = !unreadOnly || !readUrls.has(url);
            const hit = savedMatch && unreadMatch && (!q || hay.includes(q));
            card.style.display = hit ? "" : "none";
            if (hit) visibleInCat += 1;
          });
          sec.style.display = visibleInCat > 0 ? "" : "none";
          visibleTotal += visibleInCat;
        });

        emptySearchState.classList.toggle("visible", visibleTotal === 0 && sections.length > 0);
        focusedIdx = -1;
        allCards.forEach((c) => c.classList.remove("is-kb-focused"));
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

      if (unreadToggle) {
        unreadToggle.addEventListener("click", () => {
          unreadOnly = !unreadOnly;
          unreadToggle.setAttribute("aria-pressed", String(unreadOnly));
          applyFilters();
        });
      }

      searchInput.addEventListener("input", applyFilters);
      searchClear.addEventListener("click", () => {
        searchInput.value = "";
        searchInput.focus();
        applyFilters();
      });

      function toggleShortcuts(force) {
        if (!shortcutsPopover) return;
        const next = typeof force === "boolean" ? force : !shortcutsPopover.classList.contains("visible");
        shortcutsPopover.classList.toggle("visible", next);
      }

      if (shortcutsBtn) shortcutsBtn.addEventListener("click", () => toggleShortcuts());
      if (shortcutsClose) shortcutsClose.addEventListener("click", () => toggleShortcuts(false));

      syncBookmarksUi();
      syncReadUi();

      document.addEventListener("keydown", (e) => {
        if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") {
          if (e.key === "Escape") searchInput.blur();
          return;
        }
        if (e.key === "Escape") {
          toggleShortcuts(false);
          return;
        }
        if (e.key === "/") {
          e.preventDefault();
          searchInput.focus();
        } else if (e.key === "?") {
          e.preventDefault();
          toggleShortcuts();
        } else if (e.key === "t" || e.key === "T") {
          toggleTheme();
        } else if (e.key === "j") {
          e.preventDefault();
          setFocusIndex(focusedIdx + 1);
        } else if (e.key === "k") {
          e.preventDefault();
          setFocusIndex(focusedIdx <= 0 ? 0 : focusedIdx - 1);
        } else if (e.key === "o" || e.key === "Enter") {
          const visible = getVisibleCards();
          if (focusedIdx >= 0 && visible[focusedIdx]) {
            const url = visible[focusedIdx].getAttribute("data-url");
            setRead(url, true);
            window.open(url, "_blank", "noopener,noreferrer");
          }
        } else if (e.key === "b") {
          const visible = getVisibleCards();
          if (focusedIdx >= 0 && visible[focusedIdx]) {
            toggleBookmark(visible[focusedIdx].getAttribute("data-url"));
          }
        } else if (e.key === "r") {
          const visible = getVisibleCards();
          if (focusedIdx >= 0 && visible[focusedIdx]) {
            const url = visible[focusedIdx].getAttribute("data-url");
            setRead(url, !readUrls.has(url));
          }
        }
      });
    })();
  </script>
</body>
</html>`;
}
