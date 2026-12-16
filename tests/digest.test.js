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
  loadSeenUrls,
  saveSeenUrls,
} from "../src/fetcher.js";
import { parseGitHubTrendingHtml } from "../src/trending.js";
import { updateFeedHealth, hasAlreadyDelivered, recordDelivery } from "../src/health.js";
import { writePwaAssets } from "../src/pwa.js";
import { summarizeWithGemini, summarizeWeeklyWithGemini } from "../src/summarizer.js";
import {
  renderAllOutputs,
  renderWeeklyOutputs,
  updateSearchIndex,
  loadRecentSearchItems,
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

    const recent = loadRecentSearchItems(tmpDir, 7);
    assert.equal(recent.length, 1);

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
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
