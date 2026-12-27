(function () {
  var root = document.documentElement;
  var cfgEl = document.getElementById("pageConfig");
  var cfg = {};
  if (cfgEl) {
    try { cfg = JSON.parse(cfgEl.textContent || "{}"); } catch (e) {}
  }
  var ui = cfg.ui || {};

  var themeBtn = document.getElementById("themeToggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("daily-it-theme", next); } catch (e) {}
    });
  }

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(function () {});
  }

  var input = document.getElementById("historySearchInput");
  var resultsBox = document.getElementById("searchResults");
  var directory = document.getElementById("archiveDirectory");
  var catChips = Array.from(document.querySelectorAll("#historyCatFilters .filter-chip"));
  var indexCache = null;
  var activeCat = "all";

  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function escapeRegex(s) {
    return String(s || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  // Safely escape text BEFORE applying highlight <mark> tags (zero XSS risk)
  function highlightSafe(rawText, rawQuery) {
    var safe = esc(rawText);
    if (!rawQuery) return safe;
    var safeQuery = esc(rawQuery);
    try {
      var re = new RegExp("(" + escapeRegex(safeQuery) + ")", "gi");
      return safe.replace(re, '<mark class="search-mark">$1</mark>');
    } catch (e) {
      return safe;
    }
  }

  async function loadIndex() {
    if (indexCache !== null) return indexCache;
    try {
      var res = await fetch("search-index.json", { cache: "no-store" });
      indexCache = res.ok ? await res.json() : [];
    } catch (e) {
      indexCache = [];
    }
    return indexCache;
  }

  async function runHistorySearch() {
    if (!input || !resultsBox || !directory) return;
    var rawQ = input.value.trim();
    var q = rawQ.toLowerCase();

    if (!q && activeCat === "all") {
      resultsBox.classList.remove("visible");
      resultsBox.innerHTML = "";
      directory.style.display = "";
      return;
    }

    var items = await loadIndex();
    var hits = items
      .filter(function (item) {
        if (activeCat !== "all" && item.category !== activeCat) return false;
        if (!q) return true;
        var hay = (item.title + " " + (item.originalTitle || "") + " " + item.summary + " " + item.source + " " + item.category + " " + ((item.watchlist || []).join(" "))).toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 50);

    directory.style.display = "none";
    resultsBox.classList.add("visible");

    if (!hits.length) {
      resultsBox.innerHTML = '<p class="search-status">' + esc(ui.noSearchMatches || "No matches") + '</p>';
      return;
    }

    var header = '<p class="search-status">' + esc(ui.archiveSearchMatchesPrefix || "Matches") + ': ' + hits.length + ' ' + esc(ui.itemsUnit || "") + '</p>';
    var cards = hits.map(function (h) {
      return '<a class="hit-card" href="' + esc(h.url) + '" target="_blank" rel="noopener noreferrer">' +
        '<div class="hit-meta"><span class="hit-source">' + esc(h.source) + '</span><span>' + esc(h.date) + '</span></div>' +
        '<h3 class="hit-title">' + highlightSafe(h.title, rawQ) + '</h3>' +
        '<p class="hit-summary">' + highlightSafe(h.summary, rawQ) + '</p>' +
        '</a>';
    }).join("");
    resultsBox.innerHTML = header + cards;
  }

  if (input) input.addEventListener("input", runHistorySearch);
  catChips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      activeCat = chip.getAttribute("data-cat") || "all";
      catChips.forEach(function (c) {
        var isActive = c === chip;
        c.classList.toggle("active", isActive);
        c.setAttribute("aria-selected", String(isActive));
      });
      runHistorySearch();
    });
  });

  // Hydrate feed health & contribution telemetry from status.json with filter & latency bar
  var pillsEl = document.getElementById("feedStatusSummaryPills");
  var statusBody = document.getElementById("feedStatusBody");
  var statusFilter = "all";
  var statusData = null;

  function renderStatusGrid() {
    if (!statusData || !statusBody) return;
    var feeds = statusData.feeds || [];
    var filtered = statusFilter === "failing"
      ? feeds.filter(function (f) { return !f.healthy; })
      : feeds;
    var maxLatency = Math.max(1000, ...feeds.map(function (f) { return typeof f.lastDurationMs === "number" ? f.lastDurationMs : 0; }));

    var controls = '<div class="status-filter-row">' +
      '<button type="button" class="filter-chip' + (statusFilter === "all" ? " active" : "") + '" data-sf="all">' + esc(ui.statusFilterAll || "All") + ' (' + feeds.length + ')</button>' +
      '<button type="button" class="filter-chip' + (statusFilter === "failing" ? " active" : "") + '" data-sf="failing">' + esc(ui.statusFilterFailing || "Failing") + ' (' + statusData.failingFeeds + ')</button>' +
      '</div>';

    if (!filtered.length) {
      statusBody.innerHTML = controls + '<p class="status-empty">' + esc(ui.feedStatusHealthy || "Healthy") + ' — 0</p>';
    } else {
      var rows = filtered.map(function (f) {
        var latencyMs = typeof f.lastDurationMs === "number" ? f.lastDurationMs : null;
        var latencyText = latencyMs !== null ? (latencyMs + "ms") : "-";
        var barPct = latencyMs !== null ? Math.max(4, Math.min(100, Math.round((latencyMs / maxLatency) * 100))) : 0;
        var barCls = !f.healthy ? " is-fail" : (latencyMs !== null && latencyMs > 1200 ? " is-slow" : "");
        return '<div class="feed-row">' +
          '<div class="feed-row-top"><span class="feed-dot' + (f.healthy ? "" : " is-fail") + '"></span><span>' + esc(f.name) + '</span></div>' +
          '<div class="feed-row-meta">' +
            '<span>' + esc(ui.feedStatusUptime || "Uptime") + ' ' + f.uptimePct + '%</span>' +
            '<span>' + esc(ui.feedStatusArticles || "Fetched") + ' ' + f.lastFetchedCount + '</span>' +
            '<span>' + esc(ui.feedStatusLatency || "Latency") + ' ' + latencyText + '</span>' +
          '</div>' +
          '<div class="latency-track"><div class="latency-fill' + barCls + '" style="width:' + barPct + '%;"></div></div>' +
        '</div>';
      }).join("");
      statusBody.innerHTML = controls + '<div class="status-grid">' + rows + '</div>';
    }

    Array.from(statusBody.querySelectorAll("[data-sf]")).forEach(function (btn) {
      btn.addEventListener("click", function () {
        statusFilter = btn.getAttribute("data-sf") || "all";
        renderStatusGrid();
      });
    });
  }

  fetch("status.json", { cache: "no-store" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (data) {
      if (!data || !Array.isArray(data.feeds) || !data.feeds.length) return;
      statusData = data;
      if (pillsEl) {
        pillsEl.innerHTML =
          '<span class="status-pill-ok">' + esc(ui.feedStatusHealthy || "Healthy") + ' ' + data.healthyFeeds + '/' + data.totalFeeds + '</span>' +
          (data.failingFeeds > 0 ? '<span class="status-pill-err">' + esc(ui.feedStatusFailing || "Failing") + ' ' + data.failingFeeds + '</span>' : '');
      }
      renderStatusGrid();
    })
    .catch(function () {});
})();
