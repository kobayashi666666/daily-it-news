import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { resolveLocale, formatDateInfo } from "../src/i18n.js";
import {
  cleanText,
  sanitizeHttpUrl,
  normalizeUrl,
  titleSimilarity,
  deduplicateItems,
  matchWatchlist,
  matchesMuteKeywords,
  loadSeenUrls,
  saveSeenUrls,
} from "../src/fetcher.js";
import { parseGitHubTrendingHtml } from "../src/trending.js";
import { updateFeedHealth, hasAlreadyDelivered, recordDelivery } from "../src/health.js";
import { resolveSmtpConfig, hasEmailCredentials } from "../src/mailer.js";
import { detectWebhookPlatform, buildWebhookPayload } from "../src/notifier.js";
import { runDiagnostics } from "../src/doctor.js";
import { writePwaAssets } from "../src/pwa.js";
import {
  summarizeWithGemini,
  summarizeWeeklyWithGemini,
  selectBalancedCandidates,
  resolveLlmProviders,
} from "../src/summarizer.js";
import {
  renderAllOutputs,
  renderWeeklyOutputs,
  updateSearchIndex,
  loadRecentSearchItems,
  computeWeeklyAnalytics,
} from "../src/renderer.js";

test("i18n: resolves supported locales, aliases, and safe fallback", () => {
  assert.equal(resolveLocale().code, "ja");
  assert.equal(resolveLocale("zh-CN").code, "zh");
  assert.equal(resolveLocale("zh-TW").code, "zh-TW");
  assert.equal(resolveLocale("en-US").code, "en");
  assert.equal(resolveLocale("ko-KR").code, "ko");
  assert.equal(resolveLocale("unknown-lang").code, "ja");

  const info = formatDateInfo(resolveLocale("ja"), "Asia/Tokyo", new Date("2026-12-16T00:00:00Z"));
  assert.equal(info.dateSlug, "2026-12-16");
  assert.equal(info.tzShort, "JST");
});

test("fetcher: sanitizes URLs, strips tracking params, cleans HTML, and matches watchlist", () => {
  assert.equal(sanitizeHttpUrl("javascript:alert(1)"), "");
  assert.equal(sanitizeHttpUrl("data:text/html,<h1>x</h1>"), "");
  assert.equal(sanitizeHttpUrl("https://aws.amazon.com/blogs/aws/"), "https://aws.amazon.com/blogs/aws/");

  assert.equal(
    normalizeUrl("https://example.com/post/?utm_source=hn&utm_medium=web&id=42#top"),
    "https://example.com/post/?id=42"
  );

  const cleaned = cleanText("<![CDATA[<p>Hello &amp; <b>world</b><script>evil()</script></p>]]>");
  assert.equal(cleaned, "Hello & world");

  const hits = matchWatchlist("AWS announces new Kubernetes and Claude MCP integration", [
    "AWS",
    "RHEL",
    "Kubernetes",
    "MCP",
  ]);
  assert.deepEqual(hits, ["AWS", "Kubernetes", "MCP"]);
});

test("fetcher: deduplicates identical URLs and near-duplicate cross-outlet headlines", () => {
  assert.ok(
    titleSimilarity(
      "CISA flags critical VMware vCenter authentication bypass flaw exploited in attacks",
      "CISA flags critical VMware vCenter authentication bypass flaw exploited in ransomware"
    ) >= 0.68
  );

  const items = [
    {
      title: "CISA flags critical VMware vCenter authentication bypass flaw exploited in attacks",
      url: "https://thehackernews.com/a?utm_source=rss",
      source: "The Hacker News",
    },
    {
      title: "CISA flags critical VMware vCenter authentication bypass flaw exploited in ransomware",
      url: "https://bleepingcomputer.com/b",
      source: "BleepingComputer",
    },
    {
      title: "Linux 7.4 kernel introduces new scheduler improvements",
      url: "https://phoronix.com/linux-74",
      source: "Phoronix",
    },
  ];

  const deduped = deduplicateItems(items, {});
  assert.equal(deduped.length, 2);
  assert.equal(deduped[0].source, "The Hacker News");
  assert.equal(deduped[1].source, "Phoronix");
});

test("trending: parses GitHub Trending HTML cleanly", () => {
  const sampleHtml = `
    <article class="Box-row">
      <h2><a href="/vercel/ai">vercel / ai</a></h2>
      <p class="col-9 color-fg-muted">Build AI-powered applications with TypeScript.</p>
      <span itemprop="programmingLanguage">TypeScript</span>
      <span>1,234 stars today</span>
    </article>
  `;
  const repos = parseGitHubTrendingHtml(sampleHtml, 5);
  assert.equal(repos.length, 1);
  assert.equal(repos[0].url, "https://github.com/vercel/ai");
  assert.equal(repos[0].source, "GitHub Trending");
  assert.ok(repos[0].title.includes("+1,234 stars today"));
  assert.ok(repos[0].snippet.includes("TypeScript"));
});

test("health: tracks consecutive feed failures and idempotency delivery lock", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "daily-it-health-"));
  try {
    const healthFile = path.join(tmpDir, "feed_health.json");
    const deliveryFile = path.join(tmpDir, "delivery_state.json");
    const feeds = [{ name: "Broken Feed" }, { name: "Good Feed" }];

    let res = updateFeedHealth(healthFile, feeds, [{ name: "Broken Feed", error: "HTTP 404" }], 3);
    assert.equal(res.alerts.length, 0);
    res = updateFeedHealth(healthFile, feeds, [{ name: "Broken Feed", error: "HTTP 404" }], 3);
    assert.equal(res.alerts.length, 0);
    res = updateFeedHealth(healthFile, feeds, [{ name: "Broken Feed", error: "HTTP 404" }], 3);
    assert.equal(res.alerts.length, 1);
    assert.equal(res.alerts[0].consecutiveFailures, 3);

    // Recovery resets failure counter
    res = updateFeedHealth(healthFile, feeds, [], 3);
    assert.equal(res.alerts.length, 0);
    assert.equal(res.state["Broken Feed"].consecutiveFailures, 0);

    // Idempotency lock
    assert.equal(hasAlreadyDelivered(deliveryFile, "daily:2026-12-16"), false);
    recordDelivery(deliveryFile, "daily:2026-12-16", { messageId: "msg-1" });
    assert.equal(hasAlreadyDelivered(deliveryFile, "daily:2026-12-16"), true);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("fetcher: prunes expired seen URLs beyond retention window", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "daily-it-seen-"));
  const seenFile = path.join(tmpDir, "seen.json");
  const now = Date.now();
  const oldTs = now - 20 * 24 * 60 * 60 * 1000;

  fs.writeFileSync(
    seenFile,
    JSON.stringify({ "https://old.example/1": oldTs, "https://fresh.example/2": now }),
    "utf8"
  );

  const loaded = loadSeenUrls(seenFile, 14);
  assert.equal(loaded["https://old.example/1"], undefined);
  assert.equal(typeof loaded["https://fresh.example/2"], "number");

  saveSeenUrls(seenFile, loaded, ["https://new.example/3?utm_source=x"]);
  const reloaded = loadSeenUrls(seenFile, 14);
  assert.equal(typeof reloaded["https://new.example/3"], "number");

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("summarizer: gracefully falls back for daily and weekly without GEMINI_API_KEY", async () => {
  const prevKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;

  try {
    const locale = resolveLocale("ja");
    const config = {
      settings: { target_total_items: 10 },
      categories: [{ id: "cloud", name_ja: "Cloud", accent: "#0891b2", bg_soft: "#ecfeff" }],
    };
    const candidates = [
      {
        id: "item_1",
        title: "AWS Launches Feature X",
        url: "https://aws.amazon.com/feature-x",
        source: "AWS News Blog",
        category: "cloud",
        region: "Global",
        publishedAt: "2026-12-16T01:00:00.000Z",
        snippet: "Feature X improves throughput.",
        watchlistMatches: ["AWS"],
      },
    ];

    const digest = await summarizeWithGemini(candidates, config, locale);
    assert.equal(digest.mode, "fallback");
    assert.equal(digest.items.length, 1);
    assert.equal(digest.items[0].url, "https://aws.amazon.com/feature-x");

    const weekly = await summarizeWeeklyWithGemini(
      [{ date: "2026-12-16", category: "cloud", source: "AWS News Blog", title: "AWS X", summary: "Fast", url: "https://aws.amazon.com/feature-x" }],
      locale
    );
    assert.equal(weekly.mode, "fallback");
    assert.equal(weekly.topPicks.length, 1);
  } finally {
    if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
  }
});

test("renderer & pwa: escapes XSS, builds daily, weekly, search-index, feed.xml, and PWA assets", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "daily-it-render-"));
  try {
    const locale = resolveLocale("ja");
    const dateInfo = formatDateInfo(locale, "Asia/Tokyo", new Date("2026-12-16T00:00:00Z"));
    const config = {
      settings: { search_index_retention_days: 180 },
      categories: [
        { id: "security", name_ja: "セキュリティ", short_ja: "Security", accent: "#dc2626", bg_soft: "#fef2f2" },
      ],
    };
    const digest = {
      mode: "ai",
      modelUsed: "gemini-3.5-flash-lite",
      editorialIntro: "本日のテスト総括 <script>alert(1)</script>",
      highlights: [
        {
          id: "item_1",
          headline: "重大脆弱性 <img src=x onerror=alert(1)> の修正",
          reason: "即時パッチ適用が推奨されます。",
          url: "https://thehackernews.com/test",
          source: "The Hacker News",
          region: "Global",
          category: "security",
        },
      ],
      items: [
        {
          id: "item_1",
          category: "security",
          impactTag: "セキュリティ警告",
          title: "重大脆弱性の修正リリース",
          originalTitle: "Critical Vulnerability Patched",
          summary: "管理者向けの修正アップデートが公開されました。",
          url: "https://thehackernews.com/test",
          source: "The Hacker News",
          region: "Global",
          publishedAt: "2026-12-16T01:00:00.000Z",
          watchlistMatches: ["Linux"],
        },
      ],
    };

    writePwaAssets(tmpDir, locale);
    assert.ok(fs.existsSync(path.join(tmpDir, "manifest.json")));
    assert.ok(fs.existsSync(path.join(tmpDir, "sw.js")));
    assert.ok(fs.existsSync(path.join(tmpDir, "icon.svg")));

    const out = renderAllOutputs({
      docsDir: tmpDir,
      dateInfo,
      config,
      digest,
      fetchStats: { succeededFeeds: 26, totalFeeds: 26 },
      locale,
      siteBaseUrl: "https://example.github.io/daily-it-news",
      healthAlerts: [{ name: "Dead Feed", consecutiveFailures: 4 }],
    });

    const dailyHtml = fs.readFileSync(out.dailyFilePath, "utf8");
    assert.ok(!dailyHtml.includes("<script>alert(1)</script>"));
    assert.ok(dailyHtml.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
    assert.ok(dailyHtml.includes('href="feed.xml"'));
    assert.ok(dailyHtml.includes('href="manifest.json"'));
    assert.ok(dailyHtml.includes("watchlist-badge"));
    assert.ok(out.emailHtml.includes("Dead Feed (4d)"));

    // Use fixed reference clock so this test never rots as calendar dates advance
    const fixedNow = Date.parse("2026-12-16T12:00:00Z");
    const recent = loadRecentSearchItems(tmpDir, 7, fixedNow);
    assert.equal(recent.length, 1);
    const expired = loadRecentSearchItems(tmpDir, 7, fixedNow + 8 * 24 * 60 * 60 * 1000);
    assert.equal(expired.length, 0);

    const weeklyOut = renderWeeklyOutputs({
      docsDir: tmpDir,
      weekSlug: "2026-W51",
      dateInfo,
      weekly: {
        weeklyIntro: "今週の総括",
        trends: [{ theme: "AI Agents", analysis: "急拡大中", sources: [{ title: "Test", url: "https://example.com", source: "Blog" }] }],
        topPicks: [{ title: "重大脆弱性の修正リリース", takeaway: "即時対応推奨", url: "https://thehackernews.com/test", source: "The Hacker News", date: "2026-12-16" }],
      },
      locale,
      siteBaseUrl: "https://example.github.io/daily-it-news",
    });
    assert.ok(fs.existsSync(weeklyOut.weeklyFilePath));
    assert.ok(weeklyOut.emailHtml.includes("2026-W51"));

    const archiveHtml = fs.readFileSync(path.join(tmpDir, "archive.html"), "utf8");
    assert.ok(archiveHtml.includes("historySearchInput"));
    assert.ok(archiveHtml.includes("weekly-2026-W51.html"));
    assert.ok(archiveHtml.includes("feedStatusPanel"));
    assert.ok(dailyHtml.includes("exportBookmarksBtn"));
    assert.ok(dailyHtml.includes("unreadToggleChip"));
    assert.ok(dailyHtml.includes("shortcutsPopover"));
    assert.ok(dailyHtml.includes("copy-md-btn"));
    assert.ok(dailyHtml.includes("fontSizeToggle"));

    // Compile-check every inline <script>, JSON config block, and external asset JS
    assert.ok(fs.existsSync(path.join(tmpDir, "assets", "app.css")));
    for (const assetName of ["daily.js", "archive.js", "weekly.js"]) {
      const assetCode = fs.readFileSync(path.join(tmpDir, "assets", assetName), "utf8");
      assert.doesNotThrow(() => new Function(assetCode), `assets/${assetName} has JS syntax error`);
    }
    const weeklyHtmlForCheck = fs.readFileSync(weeklyOut.weeklyFilePath, "utf8");
    for (const [label, htmlDoc] of [
      ["daily", dailyHtml],
      ["archive", archiveHtml],
      ["weekly", weeklyHtmlForCheck],
    ]) {
      const scripts = [...htmlDoc.matchAll(/<script>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
      assert.ok(scripts.length > 0, `${label} HTML should contain inline theme-init script`);
      for (const code of scripts) {
        assert.doesNotThrow(() => new Function(code), `${label} inline <script> has JS syntax error`);
      }
      const jsonBlocks = [
        ...htmlDoc.matchAll(/<script[^>]*type="application\/json"[^>]*>([\s\S]*?)<\/script>/gi),
      ].map((m) => m[1]);
      for (const rawJson of jsonBlocks) {
        assert.doesNotThrow(() => JSON.parse(rawJson), `${label} JSON script block is invalid`);
      }
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("v4.0: mute keywords, category quotas, status.json telemetry, and weekly analytics charts", () => {
  // 1. Mute keyword matching
  assert.equal(matchesMuteKeywords("[PR] Cloud Vendor Webinar Invite", ["[PR]", "Webinar"]), true);
  assert.equal(matchesMuteKeywords("新製品発表の広告タイアップ記事", ["広告", "Sponsored"]), true);
  assert.equal(matchesMuteKeywords("Linux 7.4 Kernel Scheduler Deep Dive", ["[PR]", "Sponsored", "広告"]), false);

  // 2. Category quotas and GitHub trending cap
  const categories = [
    { id: "ai", short_ja: "AI / LLM", accent: "#2563eb" },
    { id: "cloud", short_ja: "Cloud / AWS", accent: "#0891b2" },
  ];
  const candidates = [
    { id: "a1", category: "ai", isTrending: true },
    { id: "a2", category: "ai", isTrending: true },
    { id: "a3", category: "ai", isTrending: true },
    { id: "a4", category: "ai", isTrending: false },
    { id: "a5", category: "ai", isTrending: false },
    { id: "c1", category: "cloud", isTrending: false },
    { id: "c2", category: "cloud", isTrending: false },
    { id: "c3", category: "cloud", isTrending: false },
  ];
  const selected = selectBalancedCandidates(candidates, categories, 6, 36, { ai: 3, cloud: 1 }, 1);
  const aiSelected = selected.filter((i) => i.category === "ai");
  const cloudSelected = selected.filter((i) => i.category === "cloud");
  assert.equal(aiSelected.length, 3);
  assert.equal(aiSelected.filter((i) => i.isTrending).length, 1);
  assert.equal(cloudSelected.length, 1);

  // 3. Health telemetry + status.json + weekly analytics charts
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "daily-it-v4-"));
  try {
    const locale = resolveLocale("ja");
    const dateInfo = formatDateInfo(locale, "Asia/Tokyo", new Date("2026-12-16T00:00:00Z"));
    const healthFile = path.join(tmpDir, "feed_health.json");
    const feeds = [
      { name: "AWS News Blog", category: "cloud", region: "Global" },
      { name: "Red Hat Blog", category: "infra", region: "Global" },
    ];
    const healthRes = updateFeedHealth(
      healthFile,
      feeds,
      [{ name: "Red Hat Blog", error: "HTTP 503" }],
      3,
      true,
      [
        { name: "AWS News Blog", ok: true, fetchedCount: 5, durationMs: 320 },
        { name: "Red Hat Blog", ok: false, fetchedCount: 0, durationMs: 1200 },
      ]
    );
    assert.equal(healthRes.state["AWS News Blog"].lastFetchedCount, 5);
    assert.equal(healthRes.state["AWS News Blog"].lastDurationMs, 320);

    const docsDir = path.join(tmpDir, "docs");
    renderAllOutputs({
      docsDir,
      dateInfo,
      config: { settings: { search_index_retention_days: 180 }, categories, feeds },
      digest: {
        mode: "ai",
        modelUsed: "gemini-3.5-flash-lite",
        editorialIntro: "テスト",
        highlights: [],
        items: [
          {
            id: "i1",
            category: "cloud",
            title: "AWS 新機能",
            originalTitle: "AWS New Feature",
            summary: "概要",
            url: "https://aws.amazon.com/1",
            source: "AWS News Blog",
            region: "Global",
            publishedAt: "2026-12-16T01:00:00.000Z",
            watchlistMatches: ["AWS", "Kubernetes"],
          },
        ],
      },
      fetchStats: { succeededFeeds: 1, totalFeeds: 2 },
      locale,
      siteBaseUrl: "https://example.github.io/daily-it-news",
      healthAlerts: [],
      feedHealthState: healthRes.state,
    });

    const statusJson = JSON.parse(fs.readFileSync(path.join(docsDir, "status.json"), "utf8"));
    assert.equal(statusJson.totalFeeds, 2);
    assert.equal(statusJson.healthyFeeds, 1);
    assert.equal(statusJson.failingFeeds, 1);

    const analytics = computeWeeklyAnalytics(
      [
        { category: "cloud", watchlist: ["AWS", "Kubernetes"] },
        { category: "ai", watchlist: ["AWS", "Claude"] },
        { category: "ai", watchlist: ["Claude"] },
      ],
      categories,
      locale
    );
    assert.equal(analytics.totalItems, 3);
    assert.equal(analytics.categoryBreakdown[0].id, "ai");
    assert.equal(analytics.categoryBreakdown[0].pct, 67);
    assert.equal(analytics.topKeywords[0].keyword, "AWS");
    assert.equal(analytics.topKeywords[0].count, 2);

    const weeklyOut = renderWeeklyOutputs({
      docsDir,
      weekSlug: "2026-W51",
      dateInfo,
      weekly: { weeklyIntro: "総括", trends: [], topPicks: [] },
      locale,
      siteBaseUrl: "https://example.github.io/daily-it-news",
      analytics,
    });
    const weeklyHtml = fs.readFileSync(weeklyOut.weeklyFilePath, "utf8");
    assert.ok(weeklyHtml.includes("analytics-grid"));
    assert.ok(weeklyHtml.includes("Claude"));
    assert.ok(weeklyOut.emailHtml.includes("AI / LLM"));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("mailer: resolves universal SMTP presets, custom hosts, legacy Gmail, and empty credentials", () => {
  assert.equal(hasEmailCredentials({}), false);
  assert.equal(hasEmailCredentials({ SMTP_USER: "12345@qq.com" }), true);

  const qq = resolveSmtpConfig({ SMTP_USER: "12345@qq.com", SMTP_PASS: "authcode" });
  assert.equal(qq.host, "smtp.qq.com");
  assert.equal(qq.port, 465);
  assert.equal(qq.secure, true);
  assert.equal(qq.to, "12345@qq.com");

  const outlook = resolveSmtpConfig({
    SMTP_USER: "dev@outlook.com",
    SMTP_PASS: "secret",
    RECIPIENT_EMAIL: "a@example.com, b@example.com",
  });
  assert.equal(outlook.host, "smtp-mail.outlook.com");
  assert.equal(outlook.port, 587);
  assert.equal(outlook.secure, false);
  assert.equal(outlook.to, "a@example.com, b@example.com");

  const custom = resolveSmtpConfig({
    SMTP_HOST: "smtp.resend.com",
    SMTP_PORT: "587",
    SMTP_USER: "resend",
    SMTP_PASS: "re_123",
    SMTP_FROM: "Digest <news@mydomain.com>",
    RECIPIENT_EMAIL: "me@mydomain.com",
  });
  assert.equal(custom.host, "smtp.resend.com");
  assert.equal(custom.port, 587);
  assert.equal(custom.secure, false);
  assert.equal(custom.from, "Digest <news@mydomain.com>");

  const legacy = resolveSmtpConfig({
    GMAIL_USER: "alice@gmail.com",
    GMAIL_APP_PASSWORD: "abcd efgh ijkl mnop",
  });
  assert.equal(legacy.host, "smtp.gmail.com");
  assert.equal(legacy.pass, "abcdefghijklmnop");

  const gmailViaSmtpPass = resolveSmtpConfig({
    SMTP_USER: "bob@gmail.com",
    SMTP_PASS: "1111 2222 3333 4444",
  });
  assert.equal(gmailViaSmtpPass.host, "smtp.gmail.com");
  assert.equal(gmailViaSmtpPass.pass, "1111222233334444");
});

test("llm, notifier & doctor: resolves OpenAI/Gemini failover, detects webhooks, and runs diagnostics", async () => {
  // 1. LLM provider resolution & failover order
  const deepseekOnly = resolveLlmProviders({
    LLM_API_KEY: "sk-test",
    LLM_BASE_URL: "https://api.deepseek.com/v1/",
    LLM_MODEL: "deepseek-chat",
  });
  assert.equal(deepseekOnly.length, 1);
  assert.equal(deepseekOnly[0].type, "openai");
  assert.equal(deepseekOnly[0].baseUrl, "https://api.deepseek.com/v1");
  assert.equal(deepseekOnly[0].model, "deepseek-chat");

  const dualOpenAiFirst = resolveLlmProviders({
    LLM_PROVIDER: "openai",
    GEMINI_API_KEY: "gem-key",
    OPENAI_API_KEY: "oa-key",
  });
  assert.deepEqual(
    dualOpenAiFirst.map((p) => p.type),
    ["openai", "gemini"]
  );

  // 2. Webhook platform detection & payload shaping
  assert.equal(detectWebhookPlatform("https://open.feishu.cn/open-apis/bot/v2/hook/abc"), "feishu");
  assert.equal(detectWebhookPlatform("https://oapi.dingtalk.com/robot/send?access_token=1"), "dingtalk");
  assert.equal(detectWebhookPlatform("https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=1"), "wecom");
  assert.equal(detectWebhookPlatform("https://discord.com/api/webhooks/1/2"), "discord");
  assert.equal(detectWebhookPlatform("https://hooks.slack.com/services/T/B/X"), "slack");
  assert.equal(detectWebhookPlatform("https://example.com/hook"), "generic");

  const feishuPayload = buildWebhookPayload("feishu", {
    title: "Daily IT",
    intro: "Summary",
    items: [{ title: "News 1", source: "AWS", url: "https://aws.amazon.com" }],
    webUrl: "https://example.github.io/daily-it-news/",
  });
  assert.equal(feishuPayload.msg_type, "interactive");

  const discordPayload = buildWebhookPayload("discord", {
    title: "Daily IT",
    intro: "Summary",
    items: [{ title: "News 1", source: "AWS", url: "https://aws.amazon.com" }],
    webUrl: "https://example.github.io/daily-it-news/",
  });
  assert.equal(discordPayload.embeds[0].title, "Daily IT");

  // 3. Doctor self-diagnostics (offline mode)
  const diag = await runDiagnostics({
    env: {
      LLM_API_KEY: "sk-test",
      SMTP_USER: "12345@qq.com",
      SMTP_PASS: "authcode",
      WEBHOOK_URL: "https://open.feishu.cn/open-apis/bot/v2/hook/abc",
    },
    verifySmtpNetwork: false,
  });
  assert.equal(diag.ok, true);
  assert.ok(diag.checks.some((c) => c.name === "config/feeds.yaml" && c.status === "ok"));
  assert.ok(diag.checks.some((c) => c.name === "IM Notifiers" && c.detail.includes("feishu")));
});
