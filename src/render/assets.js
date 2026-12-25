import fs from "node:fs";
import path from "node:path";
import { SHARED_THEME_CSS } from "./utils.js";

export const ASSET_VERSION = "5";

const APP_CSS = `/* Daily IT News v5.0 — Claude Warm Editorial Shared Stylesheet */
${SHARED_THEME_CSS}

.reading-progress {
  position: fixed;
  top: 0;
  left: 0;
  height: 2.5px;
  width: 0%;
  background: var(--accent);
  z-index: 60;
  transition: width 80ms linear;
}

.page-shell {
  max-width: 960px;
  margin: 0 auto;
  padding: 0 24px 80px;
}

.page-shell--narrow {
  max-width: 880px;
  padding: 24px 24px 72px;
}

/* Top Masthead / Header */
.masthead,
.subpage-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 20px 0;
  border-bottom: 1px solid var(--border);
}

.subpage-header {
  padding: 0 0 18px;
  margin-bottom: 24px;
}

.subpage-header h1 {
  margin: 0;
  font-family: var(--font-serif);
  font-size: clamp(23px, 3vw, 28px);
  font-weight: 700;
  letter-spacing: -0.02em;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
}

.brand-monogram {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  background: var(--text);
  color: var(--bg);
  font-family: var(--font-serif);
  font-weight: 700;
  font-size: 14px;
  letter-spacing: -0.03em;
  display: grid;
  place-items: center;
}

.brand-name {
  font-family: var(--font-serif);
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.015em;
}

.masthead-nav,
.header-actions {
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
  border-color: var(--accent-border);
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
  padding: 40px 0 30px;
  border-bottom: 1px solid var(--border);
}

.edition-title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px 24px;
  margin-bottom: 16px;
}

.edition-header h1,
.weekly-hero-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: clamp(26px, 3.4vw, 35px);
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: -0.02em;
  text-wrap: balance;
}

.weekly-hero-title {
  margin-bottom: 12px;
}

.edition-date,
.week-tag {
  font-family: var(--font-mono);
  font-size: 13px;
  font-weight: 600;
  color: var(--accent);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.edition-intro,
.weekly-intro {
  margin: 0 0 22px;
  max-width: 68ch;
  font-size: 15.5px;
  color: var(--text-secondary);
  line-height: 1.8;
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

.read-progress-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 9px;
  border-radius: 999px;
  background: var(--surface-muted);
  color: var(--text-secondary);
  font-family: var(--font-mono);
  font-size: 11.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.notice-banner {
  margin-top: 20px;
  padding: 12px 16px;
  border-radius: var(--radius-md);
  border: 1px solid #d97706;
  background: var(--warn-bg);
  color: var(--warn-text);
  font-size: 13.5px;
}

/* Highlights Section */
.highlights-section {
  padding: 40px 0 10px;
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
  font-family: var(--font-serif);
  font-size: 21px;
  font-weight: 700;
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
  grid-template-columns: repeat(auto-fit, minmax(275px, 1fr));
  gap: 14px;
}

.highlight-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 20px 22px;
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
  line-height: 1.48;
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
  line-height: 1.7;
  flex: 1;
}

/* Sticky Controls Bar */
.controls-bar {
  position: sticky;
  top: 0;
  z-index: 20;
  background: color-mix(in srgb, var(--bg) 93%, transparent);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  padding: 16px 0 14px;
  margin-top: 26px;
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

.search-wrap,
.history-search-wrap {
  position: relative;
  display: flex;
  align-items: center;
  flex: 1;
}

.history-search-wrap {
  margin-bottom: 14px;
}

.search-icon,
.history-search-icon {
  position: absolute;
  left: 13px;
  color: var(--text-muted);
  pointer-events: none;
  display: inline-flex;
}

.search-input,
.history-search-input {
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

.history-search-input {
  min-height: 44px;
  font-size: 14.5px;
}

.search-input::placeholder,
.history-search-input::placeholder {
  color: var(--text-muted);
}

.search-input:focus,
.history-search-input:focus {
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
.export-btn:hover { background: var(--accent); color: #fdfcfa; }

.filter-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.history-cat-filters {
  margin-bottom: 24px;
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

.filter-chip:hover { border-color: var(--accent-border); color: var(--text); }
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

.unread-toggle:hover { border-color: var(--accent-border); color: var(--text); }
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
.category-section {
  padding-top: 42px;
}

.category-heading-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--border);
}

.cat-dot { width: 10px; height: 10px; border-radius: 3px; flex-shrink: 0; }
.category-heading-row h2 {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 19px;
  font-weight: 700;
  letter-spacing: -0.015em;
}

.cat-count {
  margin-left: auto;
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}

.articles-stack { display: grid; gap: 13px; }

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

.article-card:hover .article-title a { color: var(--accent); }

.article-card.is-watched {
  background: color-mix(in srgb, var(--accent-soft) 36%, var(--surface));
  border-color: var(--accent-border);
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
  font-family: var(--font-serif);
  font-size: 17.5px;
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
  line-height: 1.78;
}

[data-font-size="compact"] { --summary-size: 13.5px; }
[data-font-size="large"] { --summary-size: 16.5px; }
[data-font-size="large"] .article-title { font-size: 19.5px; }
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
  flex-wrap: wrap;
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

/* Magazine Edition Pager (Prev / Next Day) */
.edition-pager {
  display: none;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-top: 44px;
}

.edition-pager.visible { display: grid; }

.pager-link {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 16px 18px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border);
  background: var(--surface);
  box-shadow: var(--shadow-sm);
  transition: transform 180ms var(--ease-out), border-color 180ms var(--ease-out), box-shadow 180ms var(--ease-out);
}

.pager-link:hover {
  transform: translateY(-2px);
  border-color: var(--accent-border);
  box-shadow: var(--shadow-md);
}

.pager-link--next { text-align: right; grid-column: 2; }
.pager-label {
  font-size: 12px;
  font-weight: 700;
  color: var(--accent);
}
.pager-date {
  font-family: var(--font-mono);
  font-size: 14px;
  font-weight: 600;
  color: var(--text);
  font-variant-numeric: tabular-nums;
}

/* Archive Page */
.subtitle { margin: 0 0 18px; font-size: 14.5px; color: var(--text-muted); }
.search-results { display: none; margin-bottom: 28px; }
.search-results.visible { display: block; }
.search-status { font-size: 13px; font-weight: 700; color: var(--text-muted); margin: 0 0 12px; }

.hit-card {
  display: block;
  padding: 16px 18px;
  margin-bottom: 10px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  transition: border-color 150ms var(--ease-out), transform 180ms var(--ease-out);
}

.hit-card:hover { border-color: var(--accent-border); transform: translateY(-1px); }
.hit-meta { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; font-size: 12px; color: var(--text-muted); margin-bottom: 6px; font-family: var(--font-mono); }
.hit-source { font-family: var(--font-sans); font-weight: 700; color: var(--accent); background: var(--accent-soft); padding: 1px 8px; border-radius: 5px; }
.hit-title { margin: 0 0 5px; font-family: var(--font-serif); font-size: 16px; font-weight: 700; line-height: 1.45; }
.hit-summary { margin: 0; font-size: 13.5px; color: var(--text-secondary); line-height: 1.68; }

.search-mark {
  background: var(--accent-soft);
  color: var(--accent);
  border-radius: 3px;
  padding: 0 2px;
  font-weight: 700;
}

.archive-section { margin-bottom: 34px; }
.archive-section-title { margin: 0 0 14px; font-family: var(--font-serif); font-size: 18px; font-weight: 700; color: var(--text); }
.archive-list { display: grid; gap: 12px; }

.archive-card {
  display: block;
  padding: 18px 20px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  transition: transform 180ms var(--ease-out), border-color 160ms var(--ease-out), box-shadow 180ms var(--ease-out);
}

.archive-card:hover { transform: translateY(-2px); border-color: var(--accent-border); box-shadow: var(--shadow-md); }
.archive-top { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.archive-date { font-family: var(--font-mono); font-size: 15.5px; font-weight: 600; font-variant-numeric: tabular-nums; }
.archive-tag { font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 999px; background: var(--surface-muted); color: var(--text-muted); }
.archive-tag.is-latest { background: var(--accent-soft); color: var(--accent); }
.archive-count { font-family: var(--font-mono); font-size: 12px; color: var(--text-muted); font-variant-numeric: tabular-nums; }
.archive-open { margin-left: auto; display: inline-flex; align-items: center; gap: 4px; font-size: 13px; font-weight: 700; color: var(--accent); }
.archive-intro { margin: 10px 0 0; font-size: 13.5px; color: var(--text-secondary); line-height: 1.68; }

/* Feed Health & Contribution Telemetry Panel */
.status-panel {
  margin-top: 36px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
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
.status-body { padding: 14px 20px 18px; border-top: 1px solid var(--border); }
.status-filter-row { display: flex; gap: 8px; margin-bottom: 12px; flex-wrap: wrap; }
.status-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(245px, 1fr)); gap: 10px; }

.feed-row {
  padding: 11px 13px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.feed-row-top { display: flex; align-items: center; gap: 7px; font-size: 13px; font-weight: 700; }
.feed-dot { width: 8px; height: 8px; border-radius: 999px; flex-shrink: 0; background: var(--success); }
.feed-dot.is-fail { background: var(--danger); }
.feed-row-meta { display: flex; flex-wrap: wrap; gap: 8px; font-family: var(--font-mono); font-size: 11.5px; color: var(--text-muted); font-variant-numeric: tabular-nums; }
.latency-track { height: 4px; border-radius: 999px; background: var(--surface-muted); overflow: hidden; }
.latency-fill { height: 100%; border-radius: 999px; background: var(--success); }
.latency-fill.is-slow { background: #d97706; }
.latency-fill.is-fail { background: var(--danger); }
.status-empty { margin: 0; font-size: 13.5px; color: var(--text-muted); }

/* Weekly Recap Page */
.weekly-metrics-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 22px;
  padding: 14px 18px;
  margin-bottom: 24px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border);
  background: var(--surface);
  font-size: 13px;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}

.weekly-metric-value {
  font-family: var(--font-mono);
  font-weight: 700;
  color: var(--text);
  margin-right: 4px;
}

.section-title-serif {
  margin: 34px 0 16px;
  font-family: var(--font-serif);
  font-size: 21px;
  font-weight: 700;
  letter-spacing: -0.015em;
}

.analytics-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 14px;
  margin-bottom: 28px;
}

.analytics-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 18px 20px;
  box-shadow: var(--shadow-sm);
}

.analytics-title { margin: 0 0 14px; font-size: 14.5px; font-weight: 700; color: var(--text); }
.bars-stack { display: flex; flex-direction: column; gap: 10px; }
.bar-row { display: flex; flex-direction: column; gap: 4px; }
.bar-label-row { display: flex; justify-content: space-between; align-items: baseline; font-size: 12.5px; gap: 8px; }
.bar-name { font-weight: 600; color: var(--text-secondary); }
.bar-val { font-family: var(--font-mono); font-size: 11.5px; color: var(--text-muted); font-variant-numeric: tabular-nums; }
.bar-track { height: 7px; border-radius: 999px; background: var(--surface-muted); overflow: hidden; }
.bar-fill { height: 100%; border-radius: 999px; }

.trend-card,
.pick-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 20px 22px;
  margin-bottom: 14px;
  box-shadow: var(--shadow-sm);
  transition: transform 180ms var(--ease-out), border-color 180ms var(--ease-out), box-shadow 180ms var(--ease-out);
}

.trend-card:hover,
.pick-card:hover { transform: translateY(-1px); border-color: var(--accent-border); box-shadow: var(--shadow-md); }
.trend-card h3,
.pick-card h3 { margin: 0 0 8px; font-family: var(--font-serif); font-size: 17px; font-weight: 700; line-height: 1.45; }
.pick-card h3 a:hover { color: var(--accent); text-decoration: underline; }
.trend-card p,
.pick-card p { margin: 0; font-size: 14.5px; color: var(--text-secondary); }
.trend-sources { margin-top: 12px; display: flex; flex-direction: column; gap: 6px; padding-top: 10px; border-top: 1px solid var(--border); }
.trend-sources a { font-size: 13px; font-weight: 600; color: var(--accent); }
.pick-meta { font-family: var(--font-mono); font-size: 12px; color: var(--text-muted); margin-bottom: 6px; }

/* Popovers & Floating Controls */
.shortcuts-popover {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 60;
  width: min(330px, calc(100vw - 32px));
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-md);
  padding: 16px 18px;
  box-shadow: var(--shadow-md);
  display: none;
}

.shortcuts-popover.visible { display: block; }
.shortcuts-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; font-size: 13.5px; font-weight: 700; }
.shortcuts-close { border: none; background: transparent; color: var(--text-muted); cursor: pointer; display: inline-flex; padding: 4px; border-radius: 6px; }
.shortcuts-close:hover { background: var(--surface-muted); color: var(--text); }
.shortcuts-list { margin: 0; padding: 0; list-style: none; display: grid; gap: 7px; font-size: 12.5px; color: var(--text-secondary); }
.shortcuts-list li { display: flex; align-items: center; justify-content: space-between; gap: 10px; }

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

.back-to-top {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 40;
  width: 40px;
  height: 40px;
  border-radius: 999px;
  border: 1px solid var(--border-strong);
  background: var(--surface);
  color: var(--text-secondary);
  box-shadow: var(--shadow-md);
  display: none;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: color 150ms var(--ease-out), border-color 150ms var(--ease-out), transform 150ms var(--ease-out);
}

.back-to-top.visible { display: inline-flex; }
.back-to-top:hover { color: var(--accent); border-color: var(--accent-border); transform: translateY(-2px); }

/* Footer */
.page-footer {
  margin-top: 48px;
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

.footer-links {
  display: flex;
  align-items: center;
  gap: 14px;
}

@media (max-width: 640px) {
  .page-shell { padding: 0 16px 64px; }
  .page-shell--narrow { padding: 18px 16px 56px; }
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
  .edition-pager { grid-template-columns: 1fr; }
  .pager-link--next { grid-column: auto; text-align: left; }
  .status-summary { flex-direction: column; align-items: flex-start; }
  #shortcutsBtn { display: none; }
  .back-to-top { right: 16px; bottom: 16px; }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}

@media print {
  :root, [data-theme="dark"] {
    --bg: #ffffff;
    --surface: #ffffff;
    --surface-muted: #f5f5f5;
    --text: #111111;
    --text-secondary: #333333;
    --text-muted: #555555;
    --border: #d4d4d4;
    --accent: #111111;
  }
  body { background: #fff; color: #111; font-size: 11pt; line-height: 1.5; }
  .reading-progress,
  .masthead-nav,
  .header-actions,
  .controls-bar,
  .article-actions,
  .shortcuts-popover,
  .back-to-top,
  .edition-pager,
  .status-panel { display: none !important; }
  .page-shell, .page-shell--narrow { max-width: 100%; padding: 0; }
  .article-card, .highlight-card, .trend-card, .pick-card {
    break-inside: avoid;
    box-shadow: none;
    border-color: #d4d4d4;
    transform: none !important;
  }
  a { text-decoration: none; }
}
`;

const DAILY_CLIENT_JS = `(function () {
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
        var md = "- **[" + card.getAttribute("data-title") + "](" + card.getAttribute("data-url") + ")** (" + card.getAttribute("data-source") + ")\\n  - " + card.getAttribute("data-summary");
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
      var md = lines.join("\\n") + "\\n";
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
`;

const ARCHIVE_CLIENT_JS = `(function () {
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
    return String(s || "").replace(/[.*+?^$\{}()|[\\]\\\\]/g, "\\\\$&");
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
`;

const WEEKLY_CLIENT_JS = `(function () {
  var root = document.documentElement;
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
})();
`;

export function getAppCss() {
  return APP_CSS;
}

export function getDailyClientJs() {
  return DAILY_CLIENT_JS;
}

export function getArchiveClientJs() {
  return ARCHIVE_CLIENT_JS;
}

export function getWeeklyClientJs() {
  return WEEKLY_CLIENT_JS;
}

/**
 * Emit shared external CSS and JS assets into docs/assets/ so all pages share
 * one cacheable stylesheet and clean zero-duplication client scripts.
 */
export function writeStaticAssets(docsDir) {
  const assetsDir = path.join(docsDir, "assets");
  fs.mkdirSync(assetsDir, { recursive: true });
  fs.writeFileSync(path.join(assetsDir, "app.css"), APP_CSS, "utf8");
  fs.writeFileSync(path.join(assetsDir, "daily.js"), DAILY_CLIENT_JS, "utf8");
  fs.writeFileSync(path.join(assetsDir, "archive.js"), ARCHIVE_CLIENT_JS, "utf8");
  fs.writeFileSync(path.join(assetsDir, "weekly.js"), WEEKLY_CLIENT_JS, "utf8");
  return assetsDir;
}
