(function () {
  var root = document.documentElement;
  var cfgEl = document.getElementById("pageConfig");
  var cfg = {};
  if (cfgEl) {
    try { cfg = JSON.parse(cfgEl.textContent || "{}"); } catch (e) {}
  }
  var currentSlug = cfg.dateSlug || "";
  var labels = cfg.ui || {};

  function toggleTheme() {
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("daily-it-theme", next); } catch (e) {}
  }

  var themeBtn = document.getElementById("themeToggle");
  if (themeBtn) themeBtn.addEventListener("click", toggleTheme);

  // Reading font-size cycler (normal -> large -> compact)
  var fontSizes = ["normal", "large", "compact"];
  var fontSizeBtn = document.getElementById("fontSizeToggle");
  if (fontSizeBtn) {
    fontSizeBtn.addEventListener("click", function () {
      var cur = root.getAttribute("data-font-size") || "normal";
      var next = fontSizes[(fontSizes.indexOf(cur) + 1) % fontSizes.length];
      if (next === "normal") root.removeAttribute("data-font-size");
      else root.setAttribute("data-font-size", next);
      try { localStorage.setItem("daily-it-font-size", next); } catch (e) {}
    });
  }

  // Copy permanent date URL
  var copyBtn = document.getElementById("copyPermalinkBtn");
  if (copyBtn) {
    copyBtn.addEventListener("click", async function () {
      var slug = copyBtn.getAttribute("data-slug") || currentSlug;
      var permalink = new URL(slug + ".html", window.location.href).href;
      try {
        await navigator.clipboard.writeText(permalink);
        var labelEl = copyBtn.querySelector(".copy-label");
        var original = copyBtn.getAttribute("data-label");
        if (labelEl) {
          labelEl.textContent = copyBtn.getAttribute("data-copied");
          setTimeout(function () { labelEl.textContent = original; }, 1800);
        }
      } catch (e) {
        window.location.href = permalink;
      }
    });
  }

  // Hydrate Latest button + Prev/Next edition pager from archive.json
  var latestBtn = document.getElementById("latestEditionBtn");
  var pagerEl = document.getElementById("editionPager");
  var prevUrl = "";
  var nextUrl = "";

  if (currentSlug && (latestBtn || pagerEl)) {
    fetch("archive.json", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (list) {
        if (!Array.isArray(list)) return;
        var dailies = list.filter(function (e) { return (e.type || "daily") === "daily"; });
        if (!dailies.length) return;
        var latestDaily = dailies[0];
        if (latestBtn && latestDaily.date && latestDaily.date !== currentSlug) {
          latestBtn.style.display = "inline-flex";
        }
        var idx = dailies.findIndex(function (e) { return e.date === currentSlug; });
        if (idx === -1 || !pagerEl) return;
        var prevEntry = dailies[idx + 1] || null;
        var nextEntry = idx > 0 ? dailies[idx - 1] : null;
        var html = "";
        if (prevEntry) {
          prevUrl = prevEntry.file || (prevEntry.date + ".html");
          html += '<a class="pager-link pager-link--prev" href="' + prevUrl + '">' +
            '<span class="pager-label">&larr; ' + escapeHtmlClient(labels.prevEdition || "Previous") + '</span>' +
            '<span class="pager-date">' + escapeHtmlClient(prevEntry.date) + '</span>' +
            '</a>';
        }
        if (nextEntry) {
          nextUrl = nextEntry.file || (nextEntry.date + ".html");
          html += '<a class="pager-link pager-link--next" href="' + nextUrl + '">' +
            '<span class="pager-label">' + escapeHtmlClient(labels.nextEdition || "Next") + ' &rarr;</span>' +
            '<span class="pager-date">' + escapeHtmlClient(nextEntry.date) + '</span>' +
            '</a>';
        }
        if (html) {
          pagerEl.innerHTML = html;
          pagerEl.classList.add("visible");
        }
      })
      .catch(function () {});
  }

  function escapeHtmlClient(str) {
    return String(str || "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(function () {});
  }

  // Reading progress bar + Back to top button
  var progressEl = document.getElementById("readingProgress");
  var backToTopBtn = document.getElementById("backToTopBtn");
  window.addEventListener("scroll", function () {
    var docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (progressEl) {
      var pct = docHeight > 0 ? Math.min(100, (window.scrollY / docHeight) * 100) : 0;
      progressEl.style.width = pct + "%";
    }
    if (backToTopBtn) {
      backToTopBtn.classList.toggle("visible", window.scrollY > 480);
    }
  }, { passive: true });

  if (backToTopBtn) {
    backToTopBtn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  var chips = Array.from(document.querySelectorAll(".filter-chip"));
  var sections = Array.from(document.querySelectorAll(".category-section"));
  var allCards = Array.from(document.querySelectorAll(".article-card"));
  var searchInput = document.getElementById("searchInput");
  var searchClear = document.getElementById("searchClear");
  var emptySearchState = document.getElementById("emptySearchState");
  var bookmarkBtns = Array.from(document.querySelectorAll(".bookmark-btn"));
  var readBtns = Array.from(document.querySelectorAll(".read-toggle-btn"));
  var savedCountEl = document.getElementById("savedCount");
  var readProgressMeta = document.getElementById("readProgressMeta");
  var unreadToggle = document.getElementById("unreadToggleChip");
  var exportBtn = document.getElementById("exportBookmarksBtn");
  var shortcutsPopover = document.getElementById("shortcutsPopover");
  var shortcutsBtn = document.getElementById("shortcutsBtn");
  var shortcutsClose = document.getElementById("shortcutsClose");

  var BOOKMARK_KEY = "daily-it-bookmarks-v1";
  var READ_KEY = "daily-it-read-v1";
  var activeCat = "all";
  var unreadOnly = false;
  var focusedIdx = -1;

  function loadSet(key) {
    try {
      var arr = JSON.parse(localStorage.getItem(key) || "[]");
      return new Set(Array.isArray(arr) ? arr : []);
    } catch (e) {
      return new Set();
    }
  }

  function saveSet(key, set, maxEntries) {
    var limit = maxEntries || 600;
    try {
      localStorage.setItem(key, JSON.stringify(Array.from(set).slice(-limit)));
    } catch (e) {}
  }

  var bookmarks = loadSet(BOOKMARK_KEY);
  var readUrls = loadSet(READ_KEY);

  function syncBookmarksUi() {
    var onPageCount = 0;
    bookmarkBtns.forEach(function (btn) {
      var url = btn.getAttribute("data-url");
      var isSaved = bookmarks.has(url);
      if (isSaved) onPageCount += 1;
      btn.setAttribute("aria-pressed", String(isSaved));
      var label = btn.querySelector(".bm-label");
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
    var readOnPage = 0;
    allCards.forEach(function (card) {
      var url = card.getAttribute("data-url");
      var isRead = readUrls.has(url);
      if (isRead) readOnPage += 1;
      card.classList.toggle("is-read", isRead);
      var btn = card.querySelector(".read-toggle-btn");
      if (btn) {
        btn.setAttribute("aria-pressed", String(isRead));
        var label = btn.querySelector(".read-label");
        if (label) {
          label.textContent = isRead
            ? btn.getAttribute("data-label-read")
            : btn.getAttribute("data-label-unread");
        }
      }
    });
    if (readProgressMeta) {
      readProgressMeta.textContent = readOnPage + "/" + allCards.length + " " + (labels.readProgressSuffix || "read");
    }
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

  bookmarkBtns.forEach(function (btn) {
    btn.addEventListener("click", function () { toggleBookmark(btn.getAttribute("data-url")); });
  });

  readBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var url = btn.getAttribute("data-url");
      setRead(url, !readUrls.has(url));
    });
  });

  allCards.forEach(function (card) {
    card.querySelectorAll(".article-link").forEach(function (link) {
      link.addEventListener("click", function () { setRead(card.getAttribute("data-url"), true); });
    });
    var copyMdBtn = card.querySelector(".copy-md-btn");
    if (copyMdBtn) {
      copyMdBtn.addEventListener("click", async function () {
        var md = "- **[" + card.getAttribute("data-title") + "](" + card.getAttribute("data-url") + ")** (" + card.getAttribute("data-source") + ")\n  - " + card.getAttribute("data-summary");
        try {
          await navigator.clipboard.writeText(md);
          var lbl = copyMdBtn.querySelector(".copy-md-label");
          var orig = copyMdBtn.getAttribute("data-label");
          if (lbl) {
            lbl.textContent = copyMdBtn.getAttribute("data-copied");
            setTimeout(function () { lbl.textContent = orig; }, 1600);
          }
        } catch (e) {}
      });
    }
  });

  if (exportBtn) {
    exportBtn.addEventListener("click", async function () {
      var savedCards = allCards.filter(function (c) { return bookmarks.has(c.getAttribute("data-url")); });
      if (!savedCards.length) return;
      var slug = exportBtn.getAttribute("data-slug") || "digest";
      var lines = ["# Daily IT News Saved (" + slug + ")", ""];
      savedCards.forEach(function (c) {
        lines.push("- **[" + c.getAttribute("data-title") + "](" + c.getAttribute("data-url") + ")** (" + c.getAttribute("data-source") + ")");
        lines.push("  - " + c.getAttribute("data-summary"));
      });
      var md = lines.join("\n") + "\n";
      try { await navigator.clipboard.writeText(md); } catch (e) {}
      var blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
      var dl = document.createElement("a");
      dl.href = URL.createObjectURL(blob);
      dl.download = "daily-it-news-saved-" + slug + ".md";
      dl.click();
      setTimeout(function () { URL.revokeObjectURL(dl.href); }, 1500);
      var labelEl = exportBtn.querySelector(".export-label");
      var orig = exportBtn.getAttribute("data-label");
      if (labelEl) {
        labelEl.textContent = exportBtn.getAttribute("data-done");
        setTimeout(function () { labelEl.textContent = orig; }, 1800);
      }
    });
  }

  function getVisibleCards() {
    return allCards.filter(function (c) {
      var sec = c.closest(".category-section");
      return c.style.display !== "none" && (!sec || sec.style.display !== "none");
    });
  }

  function setFocusIndex(nextIdx) {
    var visible = getVisibleCards();
    allCards.forEach(function (c) { c.classList.remove("is-kb-focused"); });
    if (!visible.length) {
      focusedIdx = -1;
      return;
    }
    focusedIdx = Math.max(0, Math.min(nextIdx, visible.length - 1));
    var target = visible[focusedIdx];
    target.classList.add("is-kb-focused");
    target.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  function applyFilters() {
    var q = searchInput ? searchInput.value.trim().toLowerCase() : "";
    if (searchClear) searchClear.classList.toggle("visible", q.length > 0);
    var visibleTotal = 0;

    sections.forEach(function (sec) {
      var catMatch =
        activeCat === "all" ||
        activeCat === "saved" ||
        sec.getAttribute("data-cat") === activeCat;
      if (!catMatch) {
        sec.style.display = "none";
        return;
      }
      var cards = Array.from(sec.querySelectorAll(".article-card"));
      var visibleInCat = 0;
      cards.forEach(function (card) {
        var hay = card.getAttribute("data-search") || "";
        var url = card.getAttribute("data-url");
        var savedMatch = activeCat !== "saved" || bookmarks.has(url);
        var unreadMatch = !unreadOnly || !readUrls.has(url);
        var hit = savedMatch && unreadMatch && (!q || hay.includes(q));
        card.style.display = hit ? "" : "none";
        if (hit) visibleInCat += 1;
      });
      sec.style.display = visibleInCat > 0 ? "" : "none";
      visibleTotal += visibleInCat;
    });

    if (emptySearchState) {
      emptySearchState.classList.toggle("visible", visibleTotal === 0 && sections.length > 0);
    }
    focusedIdx = -1;
    allCards.forEach(function (c) { c.classList.remove("is-kb-focused"); });
  }

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      activeCat = chip.getAttribute("data-cat");
      chips.forEach(function (c) {
        var isActive = c === chip;
        c.classList.toggle("active", isActive);
        c.setAttribute("aria-selected", String(isActive));
      });
      applyFilters();
    });
  });

  if (unreadToggle) {
    unreadToggle.addEventListener("click", function () {
      unreadOnly = !unreadOnly;
      unreadToggle.setAttribute("aria-pressed", String(unreadOnly));
      applyFilters();
    });
  }

  if (searchInput) searchInput.addEventListener("input", applyFilters);
  if (searchClear && searchInput) {
    searchClear.addEventListener("click", function () {
      searchInput.value = "";
      searchInput.focus();
      applyFilters();
    });
  }

  function toggleShortcuts(force) {
    if (!shortcutsPopover) return;
    var next = typeof force === "boolean" ? force : !shortcutsPopover.classList.contains("visible");
    shortcutsPopover.classList.toggle("visible", next);
  }

  if (shortcutsBtn) shortcutsBtn.addEventListener("click", function () { toggleShortcuts(); });
  if (shortcutsClose) shortcutsClose.addEventListener("click", function () { toggleShortcuts(false); });

  syncBookmarksUi();
  syncReadUi();

  document.addEventListener("keydown", function (e) {
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) {
      if (e.key === "Escape" && searchInput) searchInput.blur();
      return;
    }
    if (e.key === "Escape") {
      toggleShortcuts(false);
    } else if (e.key === "/" && searchInput) {
      e.preventDefault();
      searchInput.focus();
    } else if (e.key === "?") {
      e.preventDefault();
      toggleShortcuts();
    } else if (e.key === "t" || e.key === "T") {
      toggleTheme();
    } else if (e.key === "[" && prevUrl) {
      window.location.href = prevUrl;
    } else if (e.key === "]" && nextUrl) {
      window.location.href = nextUrl;
    } else if (e.key === "j") {
      e.preventDefault();
      setFocusIndex(focusedIdx + 1);
    } else if (e.key === "k") {
      e.preventDefault();
      setFocusIndex(focusedIdx <= 0 ? 0 : focusedIdx - 1);
    } else if (e.key === "o" || e.key === "Enter") {
      var visibleOpen = getVisibleCards();
      if (focusedIdx >= 0 && visibleOpen[focusedIdx]) {
        var openUrl = visibleOpen[focusedIdx].getAttribute("data-url");
        setRead(openUrl, true);
        window.open(openUrl, "_blank", "noopener,noreferrer");
      }
    } else if (e.key === "b") {
      var visibleBm = getVisibleCards();
      if (focusedIdx >= 0 && visibleBm[focusedIdx]) {
        toggleBookmark(visibleBm[focusedIdx].getAttribute("data-url"));
      }
    } else if (e.key === "r") {
      var visibleRead = getVisibleCards();
      if (focusedIdx >= 0 && visibleRead[focusedIdx]) {
        var readUrl = visibleRead[focusedIdx].getAttribute("data-url");
        setRead(readUrl, !readUrls.has(readUrl));
      }
    }
  });
})();
