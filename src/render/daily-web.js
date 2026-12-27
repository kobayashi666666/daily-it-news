import {
  ICONS,
  escapeHtml,
  formatPubTime,
  estimateReadingMinutes,
  renderThemeInitScript,
  serializeConfigForScript,
} from "./utils.js";
import { ASSET_VERSION } from "./assets.js";

/**
 * Render the daily editorial web report HTML (Claude Warm Editorial, v5.0).
 * Styles and client scripts live in shared cacheable assets/app.css & assets/daily.js.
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

  const pageConfig = {
    dateSlug: dateInfo.dateSlug,
    ui: {
      prevEdition: ui.prevEdition,
      nextEdition: ui.nextEdition,
      readProgressSuffix: ui.readProgressSuffix,
    },
  };

  return `<!DOCTYPE html>
<html lang="${escapeHtml(locale.htmlLang)}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(ui.brandName)} — ${escapeHtml(dateInfo.dateLabel)}</title>
  <meta name="theme-color" content="#191816" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <link rel="manifest" href="manifest.json" />
  <link rel="icon" type="image/svg+xml" href="icon.svg" />
  <link rel="alternate" type="application/rss+xml" title="${escapeHtml(ui.brandName)} RSS" href="feed.xml" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600&family=Noto+Sans+JP:wght@400;500;700&family=Noto+Serif+JP:wght@600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet" />
  ${renderThemeInitScript()}
  <link rel="stylesheet" href="assets/app.css?v=${ASSET_VERSION}" />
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
        <span class="read-progress-pill" id="readProgressMeta">0/${digest.items.length} ${escapeHtml(ui.readProgressSuffix)}</span>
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

    <nav class="edition-pager" id="editionPager" aria-label="Edition pagination"></nav>

    <footer class="page-footer">
      <span>${escapeHtml(ui.footerSourceNote)}</span>
      <div class="footer-links">
        <a class="inline-action" href="feed.xml">${ICONS.rss}<span>${escapeHtml(ui.rssFeedLabel)}</span></a>
        <a class="inline-action" href="archive.html"><span>${escapeHtml(ui.openArchive)}</span>${ICONS.arrowRight}</a>
      </div>
    </footer>
  </div>

  <button class="back-to-top" id="backToTopBtn" type="button" aria-label="${escapeHtml(ui.backToTop)}" title="${escapeHtml(ui.backToTop)}">
    ${ICONS.arrowUp}
  </button>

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
      <li><span>${escapeHtml(ui.shortcutPrevNextEdition)}</span><span><kbd>[</kbd> / <kbd>]</kbd></span></li>
      <li><span>${escapeHtml(ui.shortcutSearch)}</span><kbd>/</kbd></li>
      <li><span>${escapeHtml(ui.shortcutTheme)}</span><kbd>t</kbd></li>
    </ul>
  </aside>

  <script type="application/json" id="pageConfig">${serializeConfigForScript(pageConfig)}</script>
  <script src="assets/daily.js?v=${ASSET_VERSION}" defer></script>
</body>
</html>`;
}
