import { ICONS, SHARED_THEME_CSS, escapeHtml } from "./utils.js";

/**
 * Render archive directory page with full-history search and feed health telemetry panel.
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
  <style>
${SHARED_THEME_CSS}
    .container { max-width: 880px; margin: 0 auto; padding: 28px 24px 72px; }
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding-bottom: 18px;
      border-bottom: 1px solid var(--border);
      margin-bottom: 20px;
    }
    h1 { margin: 0; font-family: var(--font-serif); font-size: clamp(23px, 3vw, 28px); font-weight: 700; letter-spacing: -0.02em; }
    .header-actions { display: flex; align-items: center; gap: 8px; }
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
    .nav-btn:hover { border-color: var(--border-strong); color: var(--text); background: var(--surface-muted); }
    .icon-btn { width: 38px; padding: 0; justify-content: center; }
    .subtitle { margin: 0 0 18px; font-size: 14.5px; color: var(--text-muted); }
    .history-search-wrap { position: relative; margin-bottom: 24px; }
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
      transition: border-color 150ms var(--ease-out);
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
      border-radius: var(--radius-md);
      box-shadow: var(--shadow-sm);
      transition: border-color 160ms var(--ease-out), box-shadow 160ms var(--ease-out);
    }
    .archive-card:hover { border-color: var(--accent); box-shadow: var(--shadow-md); }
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
    .archive-tag.is-latest { background: var(--accent-soft); color: var(--accent); }
    .archive-count { font-family: var(--font-mono); font-size: 12px; color: var(--text-muted); font-variant-numeric: tabular-nums; }
    .archive-open {
      margin-left: auto;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 13px;
      font-weight: 700;
      color: var(--accent);
    }
    .archive-intro { margin: 10px 0 0; font-size: 13.5px; color: var(--text-secondary); line-height: 1.65; }

    /* Feed Health & Contribution Telemetry Panel */
    .status-panel {
      margin-top: 36px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      overflow: hidden;
    }
    .status-summary {
      list-style: none;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 16px 20px;
      cursor: pointer;
      font-size: 15px;
      font-weight: 700;
      user-select: none;
    }
    .status-summary::-webkit-details-marker { display: none; }
    .status-summary-left { display: inline-flex; align-items: center; gap: 8px; }
    .status-pills { display: inline-flex; align-items: center; gap: 8px; font-family: var(--font-mono); font-size: 12px; font-variant-numeric: tabular-nums; }
    .status-pill-ok { padding: 2px 9px; border-radius: 999px; background: var(--success-soft); color: var(--success); }
    .status-pill-err { padding: 2px 9px; border-radius: 999px; background: var(--danger-soft); color: var(--danger); }
    .status-body { padding: 0 20px 18px; border-top: 1px solid var(--border); }
    .status-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
      gap: 10px;
      margin-top: 14px;
    }
    .feed-row {
      padding: 10px 12px;
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      background: var(--bg);
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .feed-row-top { display: flex; align-items: center; gap: 7px; font-size: 13px; font-weight: 700; }
    .feed-dot { width: 8px; height: 8px; border-radius: 999px; flex-shrink: 0; background: var(--success); }
    .feed-dot.is-fail { background: var(--danger); }
    .feed-row-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      font-family: var(--font-mono);
      font-size: 11.5px;
      color: var(--text-muted);
      font-variant-numeric: tabular-nums;
    }
    .status-empty { margin: 14px 0 0; font-size: 13.5px; color: var(--text-muted); }

    @media (max-width: 640px) {
      .container { padding: 20px 16px 56px; }
      .status-summary { flex-direction: column; align-items: flex-start; }
    }
  </style>
</head>
<body>
  <div class="container">
    <header class="header">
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
  <script>
    (function () {
      const root = document.documentElement;
      const saved = localStorage.getItem("daily-it-theme");
      if (saved === "dark" || (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
        root.setAttribute("data-theme", "dark");
      }
      const themeBtn = document.getElementById("themeToggle");
      if (themeBtn) {
        themeBtn.addEventListener("click", () => {
          const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
          root.setAttribute("data-theme", next);
          localStorage.setItem("daily-it-theme", next);
        });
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

      // Hydrate feed health & contribution telemetry from status.json
      const pillsEl = document.getElementById("feedStatusSummaryPills");
      const statusBody = document.getElementById("feedStatusBody");
      fetch("status.json", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!data || !Array.isArray(data.feeds) || !data.feeds.length) return;
          pillsEl.innerHTML =
            '<span class="status-pill-ok">${escapeHtml(ui.feedStatusHealthy)} ' + data.healthyFeeds + '/' + data.totalFeeds + '</span>' +
            (data.failingFeeds > 0 ? '<span class="status-pill-err">${escapeHtml(ui.feedStatusFailing)} ' + data.failingFeeds + '</span>' : '');
          const rows = data.feeds.map((f) => {
            const latency = typeof f.lastDurationMs === "number" ? (f.lastDurationMs + "ms") : "-";
            return '<div class="feed-row">' +
              '<div class="feed-row-top"><span class="feed-dot' + (f.healthy ? '' : ' is-fail') + '"></span><span>' + esc(f.name) + '</span></div>' +
              '<div class="feed-row-meta">' +
                '<span>${escapeHtml(ui.feedStatusUptime)} ' + f.uptimePct + '%</span>' +
                '<span>${escapeHtml(ui.feedStatusArticles)} ' + f.lastFetchedCount + '</span>' +
                '<span>${escapeHtml(ui.feedStatusLatency)} ' + latency + '</span>' +
              '</div>' +
            '</div>';
          }).join("");
          statusBody.innerHTML = '<div class="status-grid">' + rows + '</div>';
        })
        .catch(() => {});
    })();
  </script>
</body>
</html>`;
}
