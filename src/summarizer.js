import { GoogleGenAI } from "@google/genai";

const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const FALLBACK_MODEL = "gemini-4-hydrogen";
const API_TIMEOUT_MS = 60_000;

function withTimeout(promise, ms, label) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${Math.round(ms / 1000)}s`));
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

/**
 * Pick a balanced slice of freshest candidates across all categories
 * so no single noisy feed crowds out other domains and prompts stay fast.
 */
function selectBalancedCandidates(candidates, categories, maxPerCategory = 8, maxTotal = 45) {
  const buckets = new Map(categories.map((c) => [c.id, []]));
  for (const item of candidates) {
    const bucket = buckets.get(item.category);
    if (bucket && bucket.length < maxPerCategory) {
      bucket.push(item);
    }
  }
  const balanced = [];
  for (let i = 0; i < maxPerCategory; i++) {
    for (const cat of categories) {
      const list = buckets.get(cat.id);
      if (list && list[i]) {
        balanced.push(list[i]);
        if (balanced.length >= maxTotal) return balanced;
      }
    }
  }
  return balanced;
}

const DIGEST_JSON_SCHEMA = {
  type: "object",
  properties: {
    editorial_intro_ja: {
      type: "string",
      description: "本日のIT業界全体のトレンドを2〜3文で簡潔にまとめた日本語の総括コメント。",
    },
    highlights: {
      type: "array",
      description: "本日の最重要トピック3〜5件（必ず提供された候補のidを参照すること）。",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          headline_ja: { type: "string", description: "簡潔で分かりやすい日本語の見出し。" },
          reason_ja: { type: "string", description: "なぜ重要か・実務への影響を1〜2文の日本語で説明。" },
        },
        required: ["id", "headline_ja", "reason_ja"],
      },
    },
    items: {
      type: "array",
      description: "各カテゴリに分類された厳選ニュース一覧（合計15〜24件目安）。",
      items: {
        type: "object",
        properties: {
          id: { type: "string", description: "必ず候補リストに実在するidを指定すること。" },
          category: {
            type: "string",
            enum: ["ai", "cloud", "infra", "security", "dev", "bigtech"],
          },
          title_ja: {
            type: "string",
            description: "自然な日本語タイトル（元記事が日本語の場合はそのまま活かして簡潔に整える）。",
          },
          summary_ja: {
            type: "string",
            description: "記事の要点を2〜3文の自然な日本語で要約。提供された情報のみに基づき推測や創作をしないこと。",
          },
        },
        required: ["id", "category", "title_ja", "summary_ja"],
      },
    },
  },
  required: ["editorial_intro_ja", "highlights", "items"],
};

/**
 * Fallback digest builder when GEMINI_API_KEY is missing or API temporarily fails.
 * Guarantees daily delivery with 100% real RSS sources and zero fabricated content.
 */
function buildFallbackDigest(candidates, categories, reason) {
  const validCatIds = new Set(categories.map((c) => c.id));
  const perCategoryLimit = 4;
  const buckets = new Map(categories.map((c) => [c.id, []]));

  for (const item of candidates) {
    const cat = validCatIds.has(item.category) ? item.category : "bigtech";
    const list = buckets.get(cat);
    if (list.length < perCategoryLimit) {
      list.push({
        id: item.id,
        category: cat,
        title_ja: item.title,
        summary_ja:
          item.snippet ||
          "元記事リンクから詳細をご確認ください。（AI要約は現在フォールバックモードで動作中です）",
        url: item.url,
        source: item.source,
        region: item.region,
        publishedAt: item.publishedAt,
      });
    }
  }

  const allItems = categories.flatMap((c) => buckets.get(c.id));
  const highlights = allItems.slice(0, 4).map((item) => ({
    id: item.id,
    headline_ja: item.title_ja,
    reason_ja: `${item.source} より配信された最新トピックです。リンク先で詳細を確認できます。`,
    url: item.url,
    source: item.source,
    region: item.region,
    category: item.category,
  }));

  return {
    mode: "fallback",
    fallbackReason: reason,
    modelUsed: null,
    editorialIntroJa:
      "本日はグローバルおよび国内の主要ITメディアから自動収集した最新ニュースをお届けします。（AI要約を一時スキップし、一次情報ソースをそのまま整理しています）",
    highlights,
    items: allItems,
  };
}

/**
 * Summarize & curate fetched items in Japanese using Gemini API (Interactions API).
 * Strictly verifies every returned ID against fetched items to prevent hallucinated URLs.
 */
export async function summarizeWithGemini(candidates, config) {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  const model = (process.env.GEMINI_MODEL || DEFAULT_MODEL).trim();
  const targetCount = config.settings?.target_total_items ?? 20;

  if (!candidates.length) {
    return {
      mode: "empty",
      fallbackReason: "No fresh articles fetched",
      modelUsed: null,
      editorialIntroJa: "本日は指定時間内に新しい記事が検出されませんでした。",
      highlights: [],
      items: [],
    };
  }

  if (!apiKey) {
    return buildFallbackDigest(
      candidates,
      config.categories,
      "GEMINI_API_KEY が未設定のため、RSS一次情報モードで生成しました。"
    );
  }

  const itemsById = new Map(candidates.map((item) => [item.id, item]));
  const validCatIds = new Set(config.categories.map((c) => c.id));

  // Select balanced top candidates across all 6 categories for fast, high-signal summarization
  const balancedCandidates = selectBalancedCandidates(candidates, config.categories, 8, 45);
  const promptItems = balancedCandidates.map((item) => ({
    id: item.id,
    source: item.source,
    region: item.region,
    default_category: item.category,
    published_at: item.publishedAt,
    title: item.title,
    snippet: (item.snippet || "").slice(0, 220),
  }));

  const systemInstruction = [
    "あなたはシニアITアーキテクト兼テック系ニュース編集長です。",
    "提供された実在ニュース候補リストのみを情報源として、日本語のデイリーITダイジェストを作成してください。",
    "【厳守ルール】",
    "1. 候補リストに存在しないニュース・数値・URL・事実を絶対に創作・推測しないこと。",
    "2. 出力するすべての項目は、必ず候補リストに実在する `id` を正確に引用すること。",
    "3. 重複する話題は最も一次情報に近いソース（公式ブログや主要メディア）を1つだけ選ぶこと。",
    "4. 英語記事は自然で専門用語を適切に保持した日本語へ翻訳・要約すること（AWS、Linux、CVE、LLMなどの固有名詞はそのまま維持）。",
    "5. 6つのカテゴリ（ai, cloud, infra, security, dev, bigtech）のバランスを意識し、実務に役立つ重要ニュースを優先すること。",
  ].join("\n");

  const userPrompt = [
    `以下の候補リストから、本日読む価値の高いITニュースを約${targetCount}件厳選し、指定のJSONスキーマに従って日本語ダイジェストを作成してください。`,
    "特に重要な3〜5件は `highlights` にもピックアップしてください。",
    "",
    "候補リスト(JSON):",
    JSON.stringify(promptItems),
  ].join("\n");

  const modelsToTry = model === FALLBACK_MODEL ? [model] : [model, FALLBACK_MODEL];
  let lastError = null;

  for (const currentModel of modelsToTry) {
    try {
      console.log(
        `[summarizer] Calling Gemini API (model=${currentModel}, candidates=${promptItems.length})...`
      );
      const t0 = Date.now();
      const ai = new GoogleGenAI({ apiKey });
      const interaction = await withTimeout(
        ai.interactions.create({
          model: currentModel,
          system_instruction: systemInstruction,
          input: userPrompt,
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: DIGEST_JSON_SCHEMA,
          },
        }),
        API_TIMEOUT_MS,
        `Gemini API (${currentModel})`
      );

      console.log(
        `[summarizer] Gemini responded in ${((Date.now() - t0) / 1000).toFixed(1)}s (model=${currentModel})`
      );

      const rawText = interaction.output_text;
      if (!rawText) {
        throw new Error("Gemini returned empty output_text");
      }

      const parsed = JSON.parse(rawText);

      // Strict verification: bind every item back to real fetched source & URL
      const seenIds = new Set();
      const verifiedItems = [];
      for (const entry of parsed.items || []) {
        const original = itemsById.get(entry.id);
        if (!original || seenIds.has(entry.id)) continue;
        seenIds.add(entry.id);

        const category = validCatIds.has(entry.category) ? entry.category : original.category;
        verifiedItems.push({
          id: original.id,
          category,
          title_ja: (entry.title_ja || original.title).trim(),
          summary_ja: (entry.summary_ja || original.snippet || "").trim(),
          // Locked strictly from real RSS fetch:
          url: original.url,
          source: original.source,
          region: original.region,
          publishedAt: original.publishedAt,
        });
      }

      const verifiedHighlights = [];
      const hlSeen = new Set();
      for (const hl of parsed.highlights || []) {
        const original = itemsById.get(hl.id);
        if (!original || hlSeen.has(hl.id)) continue;
        hlSeen.add(hl.id);

        const matchedItem = verifiedItems.find((i) => i.id === original.id);
        verifiedHighlights.push({
          id: original.id,
          headline_ja: (hl.headline_ja || matchedItem?.title_ja || original.title).trim(),
          reason_ja: (hl.reason_ja || matchedItem?.summary_ja || "").trim(),
          url: original.url,
          source: original.source,
          region: original.region,
          category: matchedItem?.category || original.category,
        });
      }

      if (!verifiedItems.length) {
        throw new Error("No valid item IDs matched fetched candidates");
      }

      return {
        mode: "ai",
        fallbackReason: null,
        modelUsed: currentModel,
        editorialIntroJa: (parsed.editorial_intro_ja || "").trim(),
        highlights: verifiedHighlights,
        items: verifiedItems,
      };
    } catch (err) {
      lastError = err;
      console.warn(`[summarizer] Attempt with ${currentModel} failed: ${err.message}`);
    }
  }

  console.warn(
    `[summarizer] All Gemini attempts failed, falling back to RSS mode: ${lastError?.message}`
  );
  return buildFallbackDigest(
    candidates,
    config.categories,
    `Gemini API error: ${lastError?.message}`
  );
}
