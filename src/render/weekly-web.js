import { ICONS, SHARED_THEME_CSS, escapeHtml } from "./utils.js";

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
  <style>
${SHARED_THEME_CSS}
    .container { max-width: 880px; margin: 0 auto; padding: 24px 24px 72px; }
    .header { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding-bottom: 18px; border-bottom: 1px solid var(--border); margin-bottom: 28px; }
    .nav { display: flex; gap: 8px; align-items: center; }
    .btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 38px;
      font-size: 13px;
      font-weight: 600;
      padding: 0 12px;
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      background: var(--surface);
      color: var(--text-secondary);
      font-family: inherit;
      cursor: pointer;
    }
    .btn:hover { border-color: var(--border-strong); color: var(--text); background: var(--surface-muted); }
    .icon-btn { width: 38px; padding: 0; justify-content: center; }
    h1 { margin: 0 0 12px; font-family: var(--font-serif); font-size: clamp(24px, 3vw, 32px); font-weight: 700; letter-spacing: -0.02em; text-wrap: balance; }
    .week-tag { font-family: var(--font-mono); font-size: 13px; font-weight: 600; color: var(--accent); }
    .intro { margin: 0 0 28px; max-width: 68ch; font-size: 15.5px; color: var(--text-secondary); }
    h2 { margin: 32px 0 16px; font-size: 19px; font-weight: 800; letter-spacing: -0.015em; }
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
    .analytics-title { margin: 0 0 14px; font-size: 14.5px; font-weight: 800; color: var(--text); }
    .bars-stack { display: flex; flex-direction: column; gap: 10px; }
    .bar-row { display: flex; flex-direction: column; gap: 4px; }
    .bar-label-row {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      font-size: 12.5px;
      gap: 8px;
    }
    .bar-name { font-weight: 600; color: var(--text-secondary); }
    .bar-val { font-family: var(--font-mono); font-size: 11.5px; color: var(--text-muted); font-variant-numeric: tabular-nums; }
    .bar-track { height: 7px; border-radius: 999px; background: var(--surface-muted); overflow: hidden; }
    .bar-fill { height: 100%; border-radius: 999px; }
    .trend-card, .pick-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 20px;
      margin-bottom: 14px;
      box-shadow: var(--shadow-sm);
    }
    .trend-card h3, .pick-card h3 { margin: 0 0 8px; font-size: 16.5px; font-weight: 700; line-height: 1.45; }
    .pick-card h3 a:hover { color: var(--accent); text-decoration: underline; }
    .trend-card p, .pick-card p { margin: 0; font-size: 14.5px; color: var(--text-secondary); }
    .trend-sources { margin-top: 12px; display: flex; flex-direction: column; gap: 6px; padding-top: 10px; border-top: 1px solid var(--border); }
    .trend-sources a { font-size: 13px; font-weight: 600; color: var(--accent); }
    .pick-meta { font-family: var(--font-mono); font-size: 12px; color: var(--text-muted); margin-bottom: 6px; }
    @media (max-width: 640px) {
      .container { padding: 18px 16px 56px; }
    }
  </style>
</head>
<body>
  <div class="container">
    <header class="header">
      <span class="week-tag">${escapeHtml(weekSlug)}</span>
      <nav class="nav">
        <a class="btn" href="index.html">${ICONS.arrowLeft}<span>${escapeHtml(ui.latestLink)}</span></a>
        <a class="btn" href="archive.html">${ICONS.archive}<span>${escapeHtml(ui.archiveLink)}</span></a>
        <button class="btn icon-btn" id="themeToggle" type="button" aria-label="${escapeHtml(ui.themeToggleLabel)}" title="${escapeHtml(ui.themeToggleLabel)}">${ICONS.sunMoon}</button>
      </nav>
    </header>
    <h1>${escapeHtml(ui.weeklyHeroTitle)}</h1>
    <p class="intro">${escapeHtml(weekly.weeklyIntro)}</p>
    ${renderWeeklyChartsWeb(analytics, ui)}
    ${trendsHtml ? `<h2>${escapeHtml(ui.weeklyTrendsTitle)}</h2>${trendsHtml}` : ""}
    <h2>${escapeHtml(ui.weeklyTopPicksTitle)}</h2>
    ${picksHtml}
  </div>
  <script>
    (function () {
      const root = document.documentElement;
      const saved = localStorage.getItem("daily-it-theme");
      if (saved === "dark" || (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
        root.setAttribute("data-theme", "dark");
      }
      const btn = document.getElementById("themeToggle");
      if (btn) {
        btn.addEventListener("click", () => {
          const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
          root.setAttribute("data-theme", next);
          localStorage.setItem("daily-it-theme", next);
        });
      }
    })();
  </script>
</body>
</html>`;
}

export function renderWeeklyEmailHtml({ weekSlug, weekly, locale, weeklyWebUrl, analytics = null }) {
  const ui = locale.ui;
  return `<!DOCTYPE html>
<html lang="${escapeHtml(locale.htmlLang)}">
<body style="margin:0;padding:0;background:#f5f2eb;font-family:-apple-system,BlinkMacSystemFont,'Hiragino Kaku Gothic ProN','Noto Sans JP',sans-serif;">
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
