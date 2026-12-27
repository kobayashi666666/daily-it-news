import { escapeHtml, escapeXml, formatPubTime, estimateReadingMinutes } from "./utils.js";

/**
 * Render Gmail-compatible HTML email (strictly inline styles + table outer container).
 */
export function renderEmailHtml({
  dateInfo,
  digest,
  grouped,
  locale,
  dailyWebUrl,
  archiveWebUrl,
  healthAlerts = [],
}) {
  const ui = locale.ui;
  const readingMins = estimateReadingMinutes(digest);

  // Summarize unique Watchlist keywords matched in today's curated items
  const matchedKeywords = Array.from(
    new Set(digest.items.flatMap((i) => i.watchlistMatches || []))
  );
  const matchedCount = digest.items.filter((i) => (i.watchlistMatches || []).length > 0).length;
  const watchlistBar = matchedKeywords.length
    ? `<tr>
        <td style="padding:12px 28px;background:#fef3c7;border-bottom:1px solid #fde68a;font-size:12.5px;color:#92400e;line-height:1.6;">
          <strong>${escapeHtml(ui.watchlistBadge)} (${matchedCount} ${escapeHtml(ui.itemsUnit)}):</strong>
          ${matchedKeywords.slice(0, 8).map((kw) => escapeHtml(kw)).join(" &middot; ")}
        </td>
      </tr>`
    : "";

  const preheaderText = escapeHtml((digest.editorialIntro || ui.heroTitle).slice(0, 140));

  const healthAlertBlock = healthAlerts.length
    ? `<tr>
        <td style="padding:14px 28px;background:#fffbeb;border-top:1px solid #fde68a;font-size:12px;color:#92400e;line-height:1.6;">
          <strong>${escapeHtml(ui.healthWarningTitle)}:</strong> ${escapeHtml(ui.healthWarningPrefix)}
          ${healthAlerts.map((a) => `${escapeHtml(a.name)} (${a.consecutiveFailures}d)`).join(", ")}
        </td>
      </tr>`
    : "";

  const ctaBlock = dailyWebUrl
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:18px 0 4px;">
        <tr>
          <td>
            <a href="${escapeHtml(dailyWebUrl)}" target="_blank" style="display:inline-block;background:#b55233;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;padding:11px 20px;border-radius:8px;">
              ${escapeHtml(ui.openWebReport)} &rarr;
            </a>
            ${
              archiveWebUrl
                ? `<a href="${escapeHtml(archiveWebUrl)}" target="_blank" style="display:inline-block;margin-left:14px;color:#e07a5f;font-size:13px;font-weight:600;text-decoration:underline;">${escapeHtml(ui.openArchive)}</a>`
                : ""
            }
          </td>
        </tr>
      </table>`
    : "";

  const highlightsRows = digest.highlights.length
    ? `<tr>
        <td style="padding:24px 28px 8px;">
          <h2 style="margin:0 0 14px;font-size:16px;font-weight:800;color:#1f1e1c;letter-spacing:-0.01em;">
            ${escapeHtml(ui.highlightsTitle)} (TOP ${digest.highlights.length})
          </h2>
          ${digest.highlights
            .map(
              (hl) => `
            <div style="background:#f5f2eb;border:1px solid #e6e1d6;border-radius:10px;padding:14px 16px;margin-bottom:10px;">
              <div style="font-size:11.5px;font-weight:700;color:#b55233;margin-bottom:5px;">
                ${escapeHtml(hl.source)} &middot; ${escapeHtml(hl.region)}
              </div>
              <div style="font-size:15px;font-weight:700;line-height:1.45;margin-bottom:5px;">
                <a href="${escapeHtml(hl.url)}" target="_blank" style="color:#1f1e1c;text-decoration:none;">${escapeHtml(hl.headline)}</a>
              </div>
              <div style="font-size:13.5px;color:#374151;line-height:1.65;">
                ${escapeHtml(hl.reason)}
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
        <td style="padding:18px 28px 6px;">
          <h2 style="margin:0 0 12px;font-size:16px;font-weight:800;color:#1f1e1c;padding-bottom:8px;border-bottom:2px solid ${escapeHtml(group.accent)};">
            ${escapeHtml(group.displayName)} <span style="font-size:12px;color:#52525b;font-weight:600;">(${group.items.length} ${escapeHtml(ui.itemsUnit)})</span>
          </h2>
          ${group.items
            .map((item) => {
              const showOriginal =
                item.originalTitle &&
                item.originalTitle.trim().toLowerCase() !== item.title.trim().toLowerCase();
              const hasWatchlist = Array.isArray(item.watchlistMatches) && item.watchlistMatches.length > 0;
              return `
            <div style="border-bottom:1px solid #f1f1ec;padding:12px 0 14px;">
              <div style="font-size:11.5px;color:#52525b;margin-bottom:6px;line-height:1.8;">
                <span style="display:inline-block;background:${escapeHtml(group.bg_soft)};color:${escapeHtml(group.accent)};font-weight:700;padding:2px 8px;border-radius:5px;margin-right:6px;">${escapeHtml(item.source)}</span>
                ${
                  item.impactTag
                    ? `<span style="display:inline-block;background:#f3f2ee;color:#374151;font-weight:700;padding:2px 7px;border-radius:5px;margin-right:6px;">${escapeHtml(item.impactTag)}</span>`
                    : ""
                }
                ${
                  hasWatchlist
                    ? `<span style="display:inline-block;background:#fef3c7;color:#92400e;font-weight:700;padding:2px 7px;border-radius:5px;margin-right:6px;">${escapeHtml(ui.watchlistBadge)}: ${escapeHtml(item.watchlistMatches.slice(0, 2).join(", "))}</span>`
                    : ""
                }
                <span>${escapeHtml(item.region)}</span> &middot; <span>${escapeHtml(formatPubTime(item.publishedAt, locale, dateInfo.timeZone))} ${escapeHtml(dateInfo.tzShort)}</span>
              </div>
              <div style="font-size:15px;font-weight:700;line-height:1.45;margin-bottom:4px;">
                <a href="${escapeHtml(item.url)}" target="_blank" style="color:#1f1e1c;text-decoration:none;">${escapeHtml(item.title)}</a>
              </div>
              ${
                showOriginal
                  ? `<div style="font-size:12px;color:#6b7280;line-height:1.45;margin-bottom:6px;">${escapeHtml(ui.originalTitleLabel)}: ${escapeHtml(item.originalTitle)}</div>`
                  : ""
              }
              <div style="font-size:13.5px;color:#374151;line-height:1.68;margin-bottom:6px;">
                ${escapeHtml(item.summary)}
              </div>
              <div>
                <a href="${escapeHtml(item.url)}" target="_blank" style="font-size:12.5px;font-weight:700;color:#b55233;text-decoration:none;">${escapeHtml(ui.readOriginal)} &nearr;</a>
              </div>
            </div>`;
            })
            .join("")}
        </td>
      </tr>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="${escapeHtml(locale.htmlLang)}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light dark" />
  <meta name="supported-color-schemes" content="light dark" />
  <title>${escapeHtml(ui.brandName)} ${escapeHtml(dateInfo.dateSlug)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f5f2eb;font-family:-apple-system,BlinkMacSystemFont,'Hiragino Kaku Gothic ProN','Noto Sans JP','Segoe UI',sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;opacity:0;font-size:1px;line-height:1px;color:#f5f2eb;">${preheaderText}&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f5f2eb;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="660" cellspacing="0" cellpadding="0" style="max-width:660px;width:100%;background:#fdfcfa;border-radius:14px;overflow:hidden;border:1px solid #e6e1d6;">
          <tr>
            <td style="background:#191816;padding:28px 28px 24px;color:#f2efe9;">
              <div style="font-size:12px;font-weight:700;color:#e07a5f;letter-spacing:0.04em;margin-bottom:8px;">
                ${escapeHtml(ui.brandName.toUpperCase())} &middot; ${escapeHtml(dateInfo.dateLabel)}
              </div>
              <h1 style="margin:0 0 10px;font-size:22px;line-height:1.35;color:#f2efe9;font-weight:700;font-family:Georgia,'Hiragino Mincho ProN',serif;">
                ${escapeHtml(ui.emailTitle)}
              </h1>
              <div style="font-size:12px;color:#969085;margin-bottom:12px;">
                ${digest.items.length} ${escapeHtml(ui.itemsUnit)} &middot; ${escapeHtml(ui.readingTimePrefix)} ${readingMins} ${escapeHtml(ui.readingTimeSuffix)}
              </div>
              <p style="margin:0;font-size:14px;line-height:1.68;color:#c7c2b8;">
                ${escapeHtml(digest.editorialIntro)}
              </p>
              ${ctaBlock}
            </td>
          </tr>
          ${watchlistBar}
          ${highlightsRows}
          ${categoryRows}
          ${healthAlertBlock}
          <tr>
            <td style="padding:20px 28px 24px;background:#f5f2eb;border-top:1px solid #e6e1d6;font-size:12px;color:#736e65;line-height:1.65;">
              ${escapeHtml(ui.footerSourceNote)}<br />
              ${
                dailyWebUrl
                  ? `${escapeHtml(ui.footerEmailPermalink)}: <a href="${escapeHtml(dailyWebUrl)}" style="color:#b55233;">${escapeHtml(dailyWebUrl)}</a>`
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

export function renderPlainText({ dateInfo, digest, grouped, locale, dailyWebUrl }) {
  const ui = locale.ui;
  const lines = [
    `${ui.brandName} — ${dateInfo.dateLabel}`,
    dailyWebUrl ? `${ui.openWebReport}: ${dailyWebUrl}` : "",
    "",
    digest.editorialIntro,
    "",
  ];
  for (const group of grouped) {
    lines.push(`=== ${group.displayName} ===`);
    for (const item of group.items) {
      lines.push(`- ${item.title} [${item.source}]`);
      lines.push(`  ${item.summary}`);
      lines.push(`  ${item.url}`);
    }
    lines.push("");
  }
  return lines.filter((l) => l !== undefined).join("\n");
}

export function renderRssFeedXml({ dateInfo, digest, locale, siteBaseUrl }) {
  const ui = locale.ui;
  const base = siteBaseUrl || "https://kobayashi666666.github.io/daily-it-news";
  const channelLink = `${base}/`;
  const selfLink = `${base}/feed.xml`;
  const buildDate = new Date().toUTCString();

  const itemsXml = digest.items
    .map((item) => {
      const pubDate = (() => {
        const d = new Date(item.publishedAt);
        return Number.isNaN(d.getTime()) ? buildDate : d.toUTCString();
      })();
      return `    <item>
      <title>${escapeXml(`[${item.source}] ${item.title}`)}</title>
      <link>${escapeXml(item.url)}</link>
      <guid isPermaLink="true">${escapeXml(item.url)}</guid>
      <pubDate>${pubDate}</pubDate>
      <category>${escapeXml(item.category)}</category>
      <description>${escapeXml(item.summary)}</description>
    </item>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(ui.brandName)} — ${escapeXml(ui.heroTitle)}</title>
    <link>${escapeXml(channelLink)}</link>
    <atom:link href="${escapeXml(selfLink)}" rel="self" type="application/rss+xml" />
    <description>${escapeXml(digest.editorialIntro || ui.heroTitle)}</description>
    <language>${escapeXml(locale.htmlLang)}</language>
    <lastBuildDate>${buildDate}</lastBuildDate>
${itemsXml}
  </channel>
</rss>
`;
}
