import {
  ICONS,
  escapeHtml,
  renderThemeInitScript,
  serializeConfigForScript,
} from "./utils.js";
import { ASSET_VERSION } from "./assets.js";

/**
 * Render archive directory page with category-scoped full-history search (safe <mark> highlighting)
 * and interactive feed health & latency telemetry panel.
 */
export function renderArchiveHtml(entries, latestDateSlug, locale) {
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

  const catFiltersHtml = Object.entries(locale.categories || {})
    .map(
      ([id, info]) =>
        `<button class="filter-chip" type="button" role="tab" aria-selected="false" data-cat="${escapeHtml(id)}">
          <span>${escapeHtml(info.short || id)}</span>
        </button>`
    )
    .join("");

  const pageConfig = {
    ui: {
      noSearchMatches: ui.noSearchMatches,
      archiveSearchMatchesPrefix: ui.archiveSearchMatchesPrefix,
      itemsUnit: ui.itemsUnit,
      feedStatusHealthy: ui.feedStatusHealthy,
      feedStatusFailing: ui.feedStatusFailing,
      feedStatusUptime: ui.feedStatusUptime,
      feedStatusArticles: ui.feedStatusArticles,
      feedStatusLatency: ui.feedStatusLatency,
      statusFilterAll: ui.statusFilterAll,
      statusFilterFailing: ui.statusFilterFailing,
    },
  };

  return `<!DOCTYPE html>
<html lang="${escapeHtml(locale.htmlLang)}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(ui.archivePageTitle)} — ${escapeHtml(ui.brandName)}</title>
  <meta name="theme-color" content="#191816" />
  <link rel="manifest" href="manifest.json" />
  <link rel="icon" type="image/svg+xml" href="icon.svg" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600&family=Noto+Sans+JP:wght@400;500;700&family=Noto+Serif+JP:wght@600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet" />
  ${renderThemeInitScript()}
  <link rel="stylesheet" href="assets/app.css?v=${ASSET_VERSION}" />
</head>
<body>
  <div class="page-shell page-shell--narrow">
    <header class="subpage-header">
      <h1>${escapeHtml(ui.archivePageTitle)}</h1>
      <div class="header-actions">
        <a class="nav-btn" href="${escapeHtml(latestDateSlug || "index")}.html">${ICONS.arrowLeft}<span>${escapeHtml(ui.backToLatest)}</span></a>
        <button class="nav-btn icon-btn" id="themeToggle" type="button" aria-label="${escapeHtml(ui.themeToggleLabel)}" title="${escapeHtml(ui.themeToggleLabel)}">${ICONS.sunMoon}</button>
      </div>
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
    <div class="filter-row history-cat-filters" id="historyCatFilters" role="tablist" aria-label="Archive categories">
      <button class="filter-chip active" type="button" role="tab" aria-selected="true" data-cat="all">
        <span>${escapeHtml(ui.allCategories)}</span>
      </button>
      ${catFiltersHtml}
    </div>
    <section class="search-results" id="searchResults" aria-live="polite"></section>
    <div id="archiveDirectory">
      ${weeklySectionHtml}
      ${dailySectionHtml}
    </div>

    <details class="status-panel" id="feedStatusPanel">
      <summary class="status-summary">
        <span class="status-summary-left">${ICONS.activity}<span>${escapeHtml(ui.feedStatusTitle)}</span></span>
        <span class="status-pills" id="feedStatusSummaryPills"></span>
      </summary>
      <div class="status-body" id="feedStatusBody">
        <p class="status-empty">${escapeHtml(ui.feedStatusNoData)}</p>
      </div>
    </details>
  </div>
  <script type="application/json" id="pageConfig">${serializeConfigForScript(pageConfig)}</script>
  <script src="assets/archive.js?v=${ASSET_VERSION}" defer></script>
</body>
</html>`;
}
