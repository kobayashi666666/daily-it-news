/**
 * Multi-channel IM Webhook & Telegram notifier.
 * Auto-detects Feishu/Lark, DingTalk, WeCom, Discord, Slack, and generic JSON webhooks,
 * plus Telegram Bot API via TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID.
 */

const WEBHOOK_TIMEOUT_MS = 10_000;

export function detectWebhookPlatform(rawUrl) {
  const url = String(rawUrl || "").toLowerCase();
  if (url.includes("open.feishu.cn") || url.includes("open.larksuite.com")) return "feishu";
  if (url.includes("oapi.dingtalk.com")) return "dingtalk";
  if (url.includes("qyapi.weixin.qq.com")) return "wecom";
  if (url.includes("discord.com/api/webhooks") || url.includes("discordapp.com/api/webhooks")) {
    return "discord";
  }
  if (url.includes("hooks.slack.com")) return "slack";
  return "generic";
}

function buildMarkdownSummary({ title, intro, items = [], webUrl }) {
  const lines = [`**${title}**`, ""];
  if (intro) {
    lines.push(intro, "");
  }
  for (const item of items.slice(0, 6)) {
    const label = item.source ? `[${item.source}] ` : "";
    lines.push(`- ${label}[${item.title}](${item.url})`);
  }
  if (webUrl) {
    lines.push("", `🔗 [Open Full Report](${webUrl})`);
  }
  return lines.join("\n");
}

export function buildWebhookPayload(platform, { title, intro, items = [], webUrl, dateLabel }) {
  const topItems = items.slice(0, 6);
  const md = buildMarkdownSummary({ title, intro, items: topItems, webUrl });

  if (platform === "feishu") {
    return {
      msg_type: "interactive",
      card: {
        header: {
          title: { tag: "plain_text", content: title },
          template: "blue",
        },
        elements: [
          ...(intro ? [{ tag: "markdown", content: intro }] : []),
          {
            tag: "markdown",
            content: topItems
              .map((i) => `• **[${i.source}]** [${i.title}](${i.url})`)
              .join("\n"),
          },
          ...(webUrl
            ? [
                {
                  tag: "action",
                  actions: [
                    {
                      tag: "button",
                      text: { tag: "plain_text", content: "Open Full Report" },
                      url: webUrl,
                      type: "primary",
                    },
                  ],
                },
              ]
            : []),
        ],
      },
    };
  }

  if (platform === "dingtalk") {
    return {
      msgtype: "markdown",
      markdown: {
        title,
        text: `### ${title}\n\n${md}`,
      },
    };
  }

  if (platform === "wecom") {
    return {
      msgtype: "markdown",
      markdown: {
        content: md,
      },
    };
  }

  if (platform === "discord") {
    return {
      embeds: [
        {
          title,
          url: webUrl || undefined,
          description: [
            intro || "",
            "",
            ...topItems.map((i) => `• **[${i.source}]** [${i.title}](${i.url})`),
          ]
            .join("\n")
            .slice(0, 3800),
          color: 0x1d4ed8,
          footer: dateLabel ? { text: dateLabel } : undefined,
        },
      ],
    };
  }

  if (platform === "slack") {
    return {
      text: `${title}\n${intro || ""}\n${topItems.map((i) => `• <${i.url}|${i.title}> (${i.source})`).join("\n")}${webUrl ? `\n\n<${webUrl}|Open Full Report>` : ""}`,
    };
  }

  return {
    title,
    date: dateLabel || "",
    summary: intro || "",
    url: webUrl || "",
    items: topItems.map((i) => ({ title: i.title, source: i.source, url: i.url })),
  };
}

function escapeTgHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function checkWebhookBusinessError(platform, rawText) {
  if (!rawText) return;
  let data;
  try {
    data = JSON.parse(rawText);
  } catch {
    return;
  }
  if (!data || typeof data !== "object") return;
  if (typeof data.errcode === "number" && data.errcode !== 0) {
    throw new Error(`${platform} error ${data.errcode}: ${data.errmsg || "unknown"}`);
  }
  if (typeof data.code === "number" && data.code !== 0) {
    throw new Error(`${platform} error ${data.code}: ${data.msg || data.message || "unknown"}`);
  }
  if (data.ok === false) {
    throw new Error(`${platform} error: ${data.description || data.error || "unknown"}`);
  }
}

/**
 * Send digest notifications to all configured webhooks (WEBHOOK_URL) and/or Telegram Bot.
 * Soft-fails per channel so a single webhook outage never fails the digest pipeline.
 */
export async function sendWebhookNotifications(payload, env = process.env) {
  const urls = (env.WEBHOOK_URL || "")
    .split(",")
    .map((u) => u.trim())
    .filter(Boolean);
  const tgToken = (env.TELEGRAM_BOT_TOKEN || "").trim();
  const tgChatId = (env.TELEGRAM_CHAT_ID || "").trim();

  const results = [];

  for (const url of urls) {
    const platform = detectWebhookPlatform(url);
    const body = buildWebhookPayload(platform, payload);
    try {
      const res = await fetch(url, {
        method: "POST",
        signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const txt = await res.text().catch(() => "");
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${txt.slice(0, 120)}`);
      }
      checkWebhookBusinessError(platform, txt);
      results.push({ channel: platform, ok: true });
    } catch (err) {
      console.warn(`[notifier] Webhook (${platform}) failed: ${err.message}`);
      results.push({ channel: platform, ok: false, error: err.message });
    }
  }

  if (tgToken && tgChatId) {
    const topItems = (payload.items || []).slice(0, 6);
    const tgText = [
      `<b>${escapeTgHtml(payload.title)}</b>`,
      payload.intro ? `\n${escapeTgHtml(payload.intro)}` : "",
      "",
      ...topItems.map(
        (i) => `• <b>[${escapeTgHtml(i.source)}]</b> <a href="${escapeTgHtml(i.url)}">${escapeTgHtml(i.title)}</a>`
      ),
      payload.webUrl ? `\n🔗 <a href="${escapeTgHtml(payload.webUrl)}">Open Full Report</a>` : "",
    ]
      .filter((line) => line !== undefined)
      .join("\n")
      .slice(0, 4000);

    try {
      const res = await fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
        method: "POST",
        signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: tgChatId,
          text: tgText,
          parse_mode: "HTML",
          disable_web_page_preview: true,
        }),
      });
      const txt = await res.text().catch(() => "");
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${txt.slice(0, 120)}`);
      }
      checkWebhookBusinessError("telegram", txt);
      results.push({ channel: "telegram", ok: true });
    } catch (err) {
      console.warn(`[notifier] Telegram failed: ${err.message}`);
      results.push({ channel: "telegram", ok: false, error: err.message });
    }
  }

  return results;
}
