import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { loadConfig, validateConfig } from "../src/config.js";
import {
  decodeHtmlEntities,
  cleanText,
  tokenizeTitle,
  titleSimilarity,
  deduplicateItems,
  loadSeenUrls,
  isSafePublicUrl,
} from "../src/fetcher.js";
import { capAndBalanceDigestItems, summarizeWithGemini, buildDigestSchema } from "../src/summarizer.js";
import { sendWebhookNotifications } from "../src/notifier.js";
import { runDiagnostics } from "../src/doctor.js";
import { updateSearchIndex, loadRecentSearchItems } from "../src/render/storage.js";
import { serializeConfigForScript } from "../src/render/utils.js";
import { writeStaticAssets, getArchiveClientJs } from "../src/render/assets.js";
import { renderAllOutputs, renderWeeklyOutputs } from "../src/renderer.js";
import { resolveLocale, formatDateInfo } from "../src/i18n.js";

test("v5.0 config: loads feeds.yaml defaults and flags invalid entries", () => {
  const cfg = loadConfig();
  assert.ok(cfg.feeds.length >= 25);
  assert.equal(cfg.settings.max_total_items, 22);
  const check = validateConfig(cfg);
  assert.equal(check.valid, true);
  assert.equal(check.errors.length, 0);

  const bad = validateConfig({
    settings: { target_total_items: 25, max_total_items: 20, category_quotas: { ai: 45 } },
    categories: [{ id: "ai" }],
    feeds: [{ name: "Bad Feed", url: "javascript:alert(1)", category: "unknown" }],
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.length >= 1);
  assert.ok(bad.warnings.length >= 2);
});

test("v5.0 fetcher: decodes numeric/named HTML entities and deduplicates CJK titles", () => {
  assert.equal(
    decodeHtmlEntities("AWS&#8217;s &ldquo;new&rdquo; guide &#x2F; v5 &mdash; fast &amp; clean"),
    "AWS’s “new” guide / v5 — fast & clean"
  );
  assert.equal(
    cleanText("<p>Cloudflare&#39;s Worker&hellip; <b>update</b></p>"),
    "Cloudflare's Worker… update"
  );

  // CJK 2-gram tokenization should detect near-duplicate Japanese headlines
  const jpA = "AWSが新しい生成AIエージェント基盤を発表しました";
  const jpB = "AWSが新しい生成AIエージェント基盤を正式発表";
  const jpOther = "Linuxカーネル7.4の新しいスケジューラ最適化を解説";

  assert.ok(tokenizeTitle(jpA).size >= 6);
  assert.ok(titleSimilarity(jpA, jpB) >= 0.6);
  assert.ok(titleSimilarity(jpA, jpOther) < 0.25);

  const deduped = deduplicateItems(
    [
      { title: jpA, url: "https://a.example/1", source: "Publickey" },
      { title: jpB, url: "https://b.example/2", source: "ITmedia" },
      { title: jpOther, url: "https://c.example/3", source: "Phoronix" },
    ],
    {},
    0.6
  );
  assert.equal(deduped.length, 2);
  assert.equal(deduped[0].source, "Publickey");
  assert.equal(deduped[1].source, "Phoronix");

  // Deterministic clock injection for loadSeenUrls
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "daily-it-v5-seen-"));
  try {
    const seenPath = path.join(tmpDir, "seen.json");
    const fixedNow = Date.parse("2026-12-25T00:00:00Z");
    fs.writeFileSync(
      seenPath,
      JSON.stringify({
        "https://keep.example/1": fixedNow - 10 * 86400_000,
        "https://drop.example/2": fixedNow - 20 * 86400_000,
      }),
      "utf8"
    );
    const loaded = loadSeenUrls(seenPath, 14, fixedNow);
    assert.ok(loaded["https://keep.example/1"]);
    assert.equal(loaded["https://drop.example/2"], undefined);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("v5.0 summarizer: enforces hard cap while keeping highlights, watchlist, and category balance", () => {
  const categories = [
    { id: "ai" },
    { id: "cloud" },
    { id: "infra" },
    { id: "security" },
  ];
  const items = [];
  for (let i = 1; i <= 12; i++) {
    items.push({
      id: `i_${i}`,
      category: categories[(i - 1) % categories.length].id,
      watchlistMatches: i === 11 ? ["AWS"] : [],
    });
  }
  const capped = capAndBalanceDigestItems(items, categories, new Set(["i_12"]), 6);
  assert.equal(capped.length, 6);
  assert.ok(capped.some((i) => i.id === "i_12"), "highlight item must be kept");
  assert.ok(capped.some((i) => i.id === "i_11"), "watchlist item must be kept");
  const distinctCats = new Set(capped.map((i) => i.category));
  assert.equal(distinctCats.size, 4, "capped output should preserve all categories");
});

test("v5.0 summarizer & notifier: OpenAI 400 fallback retry and webhook HTTP-200 business error check", async () => {
  const origFetch = globalThis.fetch;
  const origEnv = {
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    LLM_API_KEY: process.env.LLM_API_KEY,
    LLM_BASE_URL: process.env.LLM_BASE_URL,
    LLM_MODEL: process.env.LLM_MODEL,
  };

  try {
    // 1. OpenAI rejects response_format with 400 -> automatically retries without it
    delete process.env.GEMINI_API_KEY;
    process.env.LLM_API_KEY = "sk-mock";
    process.env.LLM_BASE_URL = "https://mock.llm/v1";
    process.env.LLM_MODEL = "mock-model";

    let llmCalls = 0;
    globalThis.fetch = async (_url, opts) => {
      llmCalls += 1;
      const body = JSON.parse(opts.body);
      if (llmCalls === 1) {
        assert.ok(body.response_format, "first attempt sends response_format");
        return new Response("response_format unsupported", { status: 400 });
      }
      assert.equal(body.response_format, undefined, "retry omits response_format");
      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content:
                  'Here is the digest:\n```json\n{"editorial_intro":"テスト総括","highlights":[{"id":"item_1","headline":"AWS新機能","reason":"重要"}],"items":[{"id":"item_1","category":"cloud","impact_tag":"重要","title":"AWS新機能","summary":"概要"}]}\n```',
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    };

    const digest = await summarizeWithGemini(
      [
        {
          id: "item_1",
          title: "AWS New Feature",
          url: "https://aws.amazon.com/new",
          source: "AWS News Blog",
          category: "cloud",
          region: "Global",
          publishedAt: "2026-12-25T00:00:00.000Z",
          snippet: "New capability",
          watchlistMatches: ["AWS"],
        },
      ],
      { settings: { target_total_items: 5, max_total_items: 5 }, categories: [{ id: "cloud" }] },
      resolveLocale("ja")
    );
    assert.equal(llmCalls, 2);
    assert.equal(digest.mode, "ai");
    assert.equal(digest.items.length, 1);
    assert.equal(digest.items[0].url, "https://aws.amazon.com/new");

    // 2. Webhook returns HTTP 200 with business error codes -> reported as ok: false
    globalThis.fetch = async (url) => {
      const s = String(url);
      if (s.includes("feishu")) {
        return new Response(JSON.stringify({ code: 19024, msg: "Key Words Not Found" }), { status: 200 });
      }
      if (s.includes("dingtalk")) {
        return new Response(JSON.stringify({ errcode: 310000, errmsg: "keywords not in content" }), { status: 200 });
      }
      if (s.includes("api.telegram.org")) {
        return new Response(JSON.stringify({ ok: false, description: "Bad Request: chat not found" }), { status: 200 });
      }
      return new Response("ok", { status: 200 });
    };

    const whResults = await sendWebhookNotifications(
      { title: "Daily IT", intro: "Summary", items: [] },
      {
        WEBHOOK_URL:
          "https://open.feishu.cn/open-apis/bot/v2/hook/a,https://oapi.dingtalk.com/robot/send?access_token=b",
        TELEGRAM_BOT_TOKEN: "123:ABC",
        TELEGRAM_CHAT_ID: "999",
      }
    );
    assert.equal(whResults.length, 3);
    assert.ok(whResults.every((r) => r.ok === false));
  } finally {
    globalThis.fetch = origFetch;
    for (const [k, v] of Object.entries(origEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
});

test("v5.0 assets & storage: deterministic index pruning, safe script JSON serialization, and static assets", () => {
  const safeJson = serializeConfigForScript({ text: "</script><img src=x>" });
  assert.ok(!safeJson.includes("</script>"));
  assert.deepEqual(JSON.parse(safeJson), { text: "</script><img src=x>" });

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "daily-it-v5-assets-"));
  try {
    const assetsDir = writeStaticAssets(tmpDir);
    for (const f of ["app.css", "daily.js", "archive.js", "weekly.js"]) {
      const full = path.join(assetsDir, f);
      assert.ok(fs.existsSync(full), `missing ${f}`);
      assert.ok(fs.statSync(full).size > 100);
    }
    const appCss = fs.readFileSync(path.join(assetsDir, "app.css"), "utf8");
    assert.ok(appCss.includes("@media print"));
    assert.ok(appCss.includes("--font-serif"));
    assert.ok(getArchiveClientJs().includes("search-mark"));

    const fixedNow = Date.parse("2026-12-25T12:00:00Z");
    updateSearchIndex(
      tmpDir,
      "2026-12-25",
      [{ category: "ai", source: "Blog", region: "Global", title: "Fresh", summary: "s", url: "https://a" }],
      10,
      fixedNow
    );
    updateSearchIndex(
      tmpDir,
      "2026-12-01",
      [{ category: "ai", source: "Blog", region: "Global", title: "Old", summary: "s", url: "https://b" }],
      10,
      fixedNow
    );
    const items = loadRecentSearchItems(tmpDir, 7, fixedNow);
    assert.equal(items.length, 1);
    assert.equal(items[0].title, "Fresh");
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("v5.1 hardening: SSRF guard, duplicate feeds, placeholder secrets, schema caps, email preheader & static JS syntax", async () => {
  // 1. SSRF URL guard
  assert.equal(isSafePublicUrl("https://aws.amazon.com/blogs/aws/feed/"), true);
  assert.equal(isSafePublicUrl("https://example.com:8443/rss.xml"), true);
  for (const unsafeUrl of [
    "http://localhost:3000/admin",
    "http://sub.localhost/test",
    "http://printer.local/feed",
    "http://127.0.0.1/secret",
    "http://10.0.0.5/internal",
    "http://172.16.1.1/api",
    "http://192.168.1.1/router",
    "http://169.254.169.254/latest/meta-data/",
    "http://0.0.0.0:8080/",
    "http://[::1]/",
    "http://[::ffff:127.0.0.1]/",
    "http://[::ffff:7f00:1]/",
    "javascript:alert(1)",
  ]) {
    assert.equal(isSafePublicUrl(unsafeUrl), false, `expected blocked: ${unsafeUrl}`);
  }

  // 2. Duplicate feed name/URL and unsafe URL detection
  const dupCheck = validateConfig({
    settings: { target_total_items: 20, max_total_items: 22 },
    categories: [{ id: "cloud" }],
    feeds: [
      { name: "AWS Blog", url: "https://aws.amazon.com/feed/", category: "cloud" },
      { name: "AWS Blog", url: "https://aws.amazon.com/feed?utm_source=rss", category: "cloud" },
      { name: "Internal", url: "http://169.254.169.254/latest/meta-data/", category: "cloud" },
    ],
  });
  assert.equal(dupCheck.valid, false);
  assert.ok(dupCheck.warnings.some((w) => w.includes("Duplicate feed names")));
  assert.ok(dupCheck.warnings.some((w) => w.includes("Duplicate feed URLs")));

  // 3. Doctor placeholder secret detection
  const diagPlaceholder = await runDiagnostics({
    env: { GEMINI_API_KEY: "your_gemini_api_key_here", SMTP_USER: "yourname@example.com" },
    verifySmtpNetwork: false,
  });
  assert.equal(diagPlaceholder.ok, false);
  const hygiene = diagPlaceholder.checks.find((c) => c.name === "Secret Hygiene");
  assert.equal(hygiene?.status, "fail");
  assert.ok(hygiene.detail.includes("GEMINI_API_KEY"));
  assert.ok(hygiene.detail.includes("SMTP_USER"));

  // 4. Schema native minItems/maxItems enforcement
  const locale = resolveLocale("ja");
  const schema = buildDigestSchema(locale, 18);
  assert.equal(schema.properties.highlights.minItems, 3);
  assert.equal(schema.properties.highlights.maxItems, 5);
  assert.equal(schema.properties.items.maxItems, 18);

  // 5. Email preheader, color-scheme meta & watchlist strip
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "daily-it-v51-email-"));
  try {
    const dateInfo = formatDateInfo(locale, "Asia/Tokyo", new Date("2026-12-27T00:00:00Z"));
    const out = renderAllOutputs({
      docsDir: tmpDir,
      dateInfo,
      config: {
        settings: { search_index_retention_days: 180 },
        categories: [{ id: "cloud", name_ja: "Cloud", short_ja: "Cloud", accent: "#0891b2", bg_soft: "#ecfeff" }],
      },
      digest: {
        mode: "ai",
        modelUsed: "gemini-3.5-flash-lite",
        editorialIntro: "本日の主要ニュース総括プレヘッダー",
        highlights: [],
        items: [
          {
            id: "i1",
            category: "cloud",
            title: "AWS新発表",
            originalTitle: "AWS New Announcement",
            summary: "詳細概要",
            url: "https://aws.amazon.com/new",
            source: "AWS News Blog",
            region: "Global",
            publishedAt: "2026-12-27T00:00:00.000Z",
            watchlistMatches: ["AWS", "Kubernetes"],
          },
        ],
      },
      fetchStats: { succeededFeeds: 1, totalFeeds: 1 },
      locale,
      siteBaseUrl: "https://example.github.io/daily-it-news",
    });
    assert.ok(out.emailHtml.includes('name="color-scheme" content="light dark"'));
    assert.ok(out.emailHtml.includes("本日の主要ニュース総括プレヘッダー"));
    assert.ok(out.emailHtml.includes("Kubernetes"));

    const weeklyOut = renderWeeklyOutputs({
      docsDir: tmpDir,
      weekSlug: "2026-W52",
      dateInfo,
      weekly: { weeklyIntro: "今週の総括プレヘッダー", trends: [], topPicks: [] },
      locale,
      siteBaseUrl: "https://example.github.io/daily-it-news",
    });
    assert.ok(weeklyOut.emailHtml.includes('name="color-scheme" content="light dark"'));
    assert.ok(weeklyOut.emailHtml.includes("今週の総括プレヘッダー"));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  // 6. Real source static JS files compile cleanly
  for (const fileName of ["daily.js", "archive.js", "weekly.js"]) {
    const src = fs.readFileSync(path.join("src", "render", "static", fileName), "utf8");
    assert.doesNotThrow(() => new Function(src), `src/render/static/${fileName} syntax error`);
  }
});
