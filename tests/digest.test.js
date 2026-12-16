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
  loadSeenUrls,
  saveSeenUrls,
} from "../src/fetcher.js";
import { summarizeWithGemini } from "../src/summarizer.js";
import { renderAllOutputs } from "../src/renderer.js";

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

test("fetcher: sanitizes URLs, strips tracking params, and cleans HTML", () => {
  assert.equal(sanitizeHttpUrl("javascript:alert(1)"), "");
  assert.equal(sanitizeHttpUrl("data:text/html,<h1>x</h1>"), "");
  assert.equal(sanitizeHttpUrl("https://aws.amazon.com/blogs/aws/"), "https://aws.amazon.com/blogs/aws/");

  assert.equal(
    normalizeUrl("https://example.com/post/?utm_source=hn&utm_medium=web&id=42#top"),
    "https://example.com/post/?id=42"
  );

  const cleaned = cleanText("<![CDATA[<p>Hello &amp; <b>world</b><script>evil()</script></p>]]>");
  assert.equal(cleaned, "Hello & world");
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

test("summarizer: gracefully falls back to verified RSS items without GEMINI_API_KEY", async () => {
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
      },
    ];

    const digest = await summarizeWithGemini(candidates, config, locale);
    assert.equal(digest.mode, "fallback");
    assert.equal(digest.items.length, 1);
    assert.equal(digest.items[0].url, "https://aws.amazon.com/feature-x");
  } finally {
    if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
  }
});

test("renderer: escapes XSS, generates web report, archive.json, feed.xml, and email HTML", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "daily-it-render-"));
  try {
    const locale = resolveLocale("ja");
    const dateInfo = formatDateInfo(locale, "Asia/Tokyo", new Date("2026-12-16T00:00:00Z"));
    const config = {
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
          title: "重大脆弱性の修正リリース",
          originalTitle: "Critical Vulnerability Patched",
          summary: "管理者向けの修正アップデートが公開されました。",
          url: "https://thehackernews.com/test",
          source: "The Hacker News",
          region: "Global",
          publishedAt: "2026-12-16T01:00:00.000Z",
        },
      ],
    };

    const out = renderAllOutputs({
      docsDir: tmpDir,
      dateInfo,
      config,
      digest,
      fetchStats: { succeededFeeds: 26, totalFeeds: 26 },
      locale,
      siteBaseUrl: "https://example.github.io/daily-it-news",
    });

    const dailyHtml = fs.readFileSync(out.dailyFilePath, "utf8");
    assert.ok(!dailyHtml.includes("<script>alert(1)</script>"));
    assert.ok(dailyHtml.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
    assert.ok(dailyHtml.includes('href="feed.xml"'));
    assert.ok(dailyHtml.includes("bookmark-btn"));

    const rssXml = fs.readFileSync(out.rssFilePath, "utf8");
    assert.ok(rssXml.includes("<rss version=\"2.0\""));
    assert.ok(rssXml.includes("https://thehackernews.com/test"));

    const archiveJson = JSON.parse(fs.readFileSync(path.join(tmpDir, "archive.json"), "utf8"));
    assert.equal(archiveJson[0].date, "2026-12-16");
    assert.equal(archiveJson[0].count, 1);

    assert.ok(out.emailHtml.includes("https://example.github.io/daily-it-news/2026-12-16.html"));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
