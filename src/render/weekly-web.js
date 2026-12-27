import { ICONS, escapeHtml, renderThemeInitScript } from "./utils.js";
import { ASSET_VERSION } from "./assets.js";

function renderWeeklyChartsWeb(analytics, ui) {
  if (!analytics || (!analytics.categoryBreakdown?.length && !analytics.topKeywords?.length)) {
    return "";
  }

  const catBars = (analytics.categoryBreakdown || [])
    .map(
      (c) => `
      <div class="bar-row">
        <div class="bar-label-row">
          <span class="bar-name">${escapeHtml(c.label)}</span>
          <span class="bar-val">${c.count} ${escapeHtml(ui.itemsUnit)} (${c.pct}%)</span>
        </div>
        <div class="bar-track">
          <div class="bar-fill" style="width:${Math.max(4, c.pct)}%;background:${escapeHtml(c.accent)};"></div>
        </div>
      </div>`
    )
    .join("");

  const maxKw = Math.max(1, ...(analytics.topKeywords || []).map((k) => k.count));
  const kwBars = (analytics.topKeywords || [])
    .map((k) => {
      const pct = Math.round((k.count / maxKw) * 100);
      return `
      <div class="bar-row">
        <div class="bar-label-row">
          <span class="bar-name">${escapeHtml(k.keyword)}</span>
          <span class="bar-val">${k.count}</span>
        </div>
        <div class="bar-track">
          <div class="bar-fill" style="width:${Math.max(8, pct)}%;background:var(--accent);"></div>
        </div>
      </div>`;
    })
    .join("");

  return `
    <section class="analytics-grid" aria-label="Weekly Analytics">
      ${
        catBars
          ? `<div class="analytics-card">
              <h2 class="analytics-title">${escapeHtml(ui.weeklyCategoryChartTitle)}</h2>
              <div class="bars-stack">${catBars}</div>
            </div>`
          : ""
      }
      ${
        kwBars
          ? `<div class="analytics-card">
              <h2 class="analytics-title">${escapeHtml(ui.weeklyKeywordsChartTitle)}</h2>
              <div class="bars-stack">${kwBars}</div>
            </div>`
          : ""
      }
    </section>`;
}

function renderWeeklyChartsEmail(analytics, ui) {
  if (!analytics || !analytics.categoryBreakdown?.length) return "";
  const rows = analytics.categoryBreakdown
    .map(
      (c) => `
      <tr>
        <td style="padding:4px 8px 4px 0;font-size:12.5px;color:#374151;white-space:nowrap;width:110px;">${escapeHtml(c.label)}</td>
        <td style="padding:4px 8px;width:100%;">
          <div style="background:#f3f2ee;border-radius:4px;height:8px;overflow:hidden;">
            <div style="background:${escapeHtml(c.accent)};height:8px;width:${Math.max(4, c.pct)}%;border-radius:4px;"></div>
          </div>
        </td>
        <td style="padding:4px 0 4px 8px;font-size:12px;color:#52525b;white-space:nowrap;text-align:right;">${c.count} (${c.pct}%)</td>
      </tr>`
    )
    .join("");

  const kwPills = (analytics.topKeywords || []).length
    ? `<div style="margin-top:12px;font-size:12px;color:#52525b;">
        <strong style="color:#1f1e1c;">${escapeHtml(ui.weeklyKeywordsChartTitle)}:</strong>
        ${analytics.topKeywords
          .map(
            (k) =>
              `<span style="display:inline-block;background:#f7ebe6;color:#b55233;font-weight:700;padding:2px 8px;border-radius:999px;margin:3px 4px 0 0;">${escapeHtml(k.keyword)} (${k.count})</span>`
          )
          .join("")}
      </div>`
    : "";

  return `<tr><td style="padding:20px 28px 6px;">
    <h2 style="margin:0 0 12px;font-size:15px;font-weight:800;color:#1f1e1c;">${escapeHtml(ui.weeklyCategoryChartTitle)}</h2>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">${rows}</table>
    ${kwPills}
  </td></tr>`;
}

export function renderWeeklyWebHtml({ weekSlug, weekly, locale, analytics = null }) {
  const ui = locale.ui;

  const metricsBarHtml = analytics
    ? `<div class="weekly-metrics-bar">
        <span><span class="weekly-metric-value">${analytics.totalItems || 0}</span> ${escapeHtml(ui.weeklySummaryItems)}</span>
        <span><span class="weekly-metric-value">${(analytics.categoryBreakdown || []).length}</span> ${escapeHtml(ui.weeklySummaryCategories)}</span>
        <span><span class="weekly-metric-value">${(analytics.topKeywords || []).length}</span> ${escapeHtml(ui.weeklySummaryKeywords)}</span>
      </div>`
    : "";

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

  return `<!DOCTYPE html>
<html lang="${escapeHtml(locale.htmlLang)}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(ui.weeklyHeroTitle)} (${escapeHtml(weekSlug)}) — ${escapeHtml(ui.brandName)}</title>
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
      <span class="week-tag">${escapeHtml(weekSlug)}</span>
      <nav class="header-actions" aria-label="Weekly navigation">
        <a class="nav-btn" href="index.html">${ICONS.arrowLeft}<span>${escapeHtml(ui.latestLink)}</span></a>
        <a class="nav-btn" href="archive.html">${ICONS.archive}<span>${escapeHtml(ui.archiveLink)}</span></a>
        <button class="nav-btn icon-btn" id="themeToggle" type="button" aria-label="${escapeHtml(ui.themeToggleLabel)}" title="${escapeHtml(ui.themeToggleLabel)}">${ICONS.sunMoon}</button>
      </nav>
    </header>
    <h1 class="weekly-hero-title">${escapeHtml(ui.weeklyHeroTitle)}</h1>
    <p class="weekly-intro">${escapeHtml(weekly.weeklyIntro)}</p>
    ${metricsBarHtml}
    ${renderWeeklyChartsWeb(analytics, ui)}
    ${trendsHtml ? `<h2 class="section-title-serif">${escapeHtml(ui.weeklyTrendsTitle)}</h2>${trendsHtml}` : ""}
    <h2 class="section-title-serif">${escapeHtml(ui.weeklyTopPicksTitle)}</h2>
    ${picksHtml}
  </div>
  <script src="assets/weekly.js?v=${ASSET_VERSION}" defer></script>
</body>
</html>`;
}

export function renderWeeklyEmailHtml({ weekSlug, weekly, locale, weeklyWebUrl, analytics = null }) {
  const ui = locale.ui;
  const preheaderText = escapeHtml((weekly.weeklyIntro || ui.weeklyHeroTitle).slice(0, 140));
  return `<!DOCTYPE html>
<html lang="${escapeHtml(locale.htmlLang)}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light dark" />
  <meta name="supported-color-schemes" content="light dark" />
  <title>${escapeHtml(ui.weeklyHeroTitle)} (${escapeHtml(weekSlug)})</title>
</head>
<body style="margin:0;padding:0;background:#f5f2eb;font-family:-apple-system,BlinkMacSystemFont,'Hiragino Kaku Gothic ProN','Noto Sans JP',sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;opacity:0;font-size:1px;line-height:1px;color:#f5f2eb;">${preheaderText}&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f5f2eb;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="660" cellspacing="0" cellpadding="0" style="max-width:660px;width:100%;background:#fdfcfa;border-radius:14px;overflow:hidden;border:1px solid #e6e1d6;">
        <tr><td style="background:#191816;padding:28px;color:#f2efe9;">
          <div style="font-size:12px;font-weight:700;color:#e07a5f;margin-bottom:8px;">WEEKLY IT RECAP &middot; ${escapeHtml(weekSlug)}</div>
          <h1 style="margin:0 0 12px;font-size:22px;color:#f2efe9;font-family:Georgia,'Hiragino Mincho ProN',serif;">${escapeHtml(ui.weeklyHeroTitle)}</h1>
          <p style="margin:0;font-size:14px;line-height:1.68;color:#c7c2b8;">${escapeHtml(weekly.weeklyIntro)}</p>
          ${weeklyWebUrl ? `<p style="margin:18px 0 0;"><a href="${escapeHtml(weeklyWebUrl)}" style="display:inline-block;background:#b55233;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;padding:11px 20px;border-radius:8px;">${escapeHtml(ui.openWebReport)} &rarr;</a></p>` : ""}
        </td></tr>
        ${renderWeeklyChartsEmail(analytics, ui)}
        ${
          (weekly.trends || []).length
            ? `<tr><td style="padding:20px 28px 8px;">
                <h2 style="margin:0 0 14px;font-size:16px;color:#1f1e1c;">${escapeHtml(ui.weeklyTrendsTitle)}</h2>
                ${weekly.trends
                  .map(
                    (t) => `<div style="background:#faf9f6;border:1px solid #e5e5e0;border-radius:10px;padding:14px 16px;margin-bottom:10px;">
                      <div style="font-size:15px;font-weight:700;color:#1f1e1c;margin-bottom:6px;">${escapeHtml(t.theme)}</div>
                      <div style="font-size:13.5px;color:#374151;line-height:1.65;">${escapeHtml(t.analysis)}</div>
                    </div>`
                  )
                  .join("")}
              </td></tr>`
            : ""
        }
        <tr><td style="padding:18px 28px 24px;">
          <h2 style="margin:0 0 14px;font-size:16px;color:#1f1e1c;">${escapeHtml(ui.weeklyTopPicksTitle)}</h2>
          ${(weekly.topPicks || [])
            .map(
              (p) => `<div style="border-bottom:1px solid #f1f1ec;padding:10px 0 12px;">
                <div style="font-size:11.5px;color:#52525b;margin-bottom:4px;">${escapeHtml(p.source)} &middot; ${escapeHtml(p.date || "")}</div>
                <div style="font-size:15px;font-weight:700;margin-bottom:4px;"><a href="${escapeHtml(p.url)}" style="color:#1f1e1c;text-decoration:none;">${escapeHtml(p.title)}</a></div>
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
}

export function renderWeeklyEmailText({ weekSlug, weekly, locale, weeklyWebUrl }) {
  const ui = locale.ui;
  return [
    `${ui.weeklyHeroTitle} (${weekSlug})`,
    weeklyWebUrl ? `${ui.openWebReport}: ${weeklyWebUrl}` : "",
    "",
    weekly.weeklyIntro,
    "",
    ...(weekly.topPicks || []).map(
      (p) => `- ${p.title} [${p.source}]\n  ${p.takeaway}\n  ${p.url}`
    ),
  ].join("\n");
}
