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

function buildDigestSchema(locale) {
  const lang = locale.languageNameNative;
  return {
    type: "object",
    properties: {
      editorial_intro: {
        type: "string",
        description: `A concise 2-3 sentence overview of today's IT & tech landscape written strictly in ${lang}.`,
      },
      highlights: {
        type: "array",
        description: `Top 3-5 most impactful stories today (must reference valid candidate IDs). All text must be in ${lang}.`,
        items: {
          type: "object",
          properties: {
            id: { type: "string" },
            headline: {
              type: "string",
              description: `Headline fully translated into natural ${lang}. Never leave foreign-language sentences untranslated.`,
            },
            reason: {
              type: "string",
              description: `1-2 sentences in ${lang} explaining why this story matters to engineers/architects.`,
            },
          },
          required: ["id", "headline", "reason"],
        },
      },
      items: {
        type: "array",
        description: `Curated news list grouped across the 6 categories (around 15-24 items).`,
        items: {
          type: "object",
          properties: {
            id: {
              type: "string",
              description: "Exact candidate ID from the provided list.",
            },
            category: {
              type: "string",
              enum: ["ai", "cloud", "infra", "security", "dev", "bigtech"],
            },
            title: {
              type: "string",
              description: `Article title FULLY TRANSLATED into natural ${lang}. Only technical proper nouns (AWS, S3, Linux, CVE, LLM, etc.) may stay in English. Do NOT copy the English title verbatim when target language is not English.`,
            },
            summary: {
              type: "string",
              description: `2-3 sentence summary in natural ${lang}, grounded strictly in the provided snippet.`,
            },
          },
          required: ["id", "category", "title", "summary"],
        },
      },
    },
    required: ["editorial_intro", "highlights", "items"],
  };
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

/**
 * Fallback digest builder when GEMINI_API_KEY is missing or API temporarily fails.
 * Guarantees daily delivery with 100% real RSS sources and zero fabricated content.
 */
function buildFallbackDigest(candidates, categories, locale, reason) {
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
        title: item.title,
        originalTitle: item.title,
        summary: item.snippet || locale.ui.readOriginal,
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
    headline: item.title,
    reason: item.summary,
    url: item.url,
    source: item.source,
    region: item.region,
    category: item.category,
  }));

  return {
    mode: "fallback",
    fallbackReason: reason,
    modelUsed: null,
    editorialIntro: locale.ui.fallbackIntro,
    highlights,
    items: allItems,
  };
}

/**
 * Summarize & curate fetched items in the target locale using Gemini API (Interactions API).
 * Strictly verifies every returned ID against fetched items to prevent hallucinated URLs.
 */
export async function summarizeWithGemini(candidates, config, locale) {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  const model = (process.env.GEMINI_MODEL || DEFAULT_MODEL).trim();
  const targetCount = config.settings?.target_total_items ?? 20;

  if (!candidates.length) {
    return {
      mode: "empty",
      fallbackReason: "No fresh articles fetched",
      modelUsed: null,
      editorialIntro: locale.ui.emptyIntro,
      highlights: [],
      items: [],
    };
  }

  if (!apiKey) {
    return buildFallbackDigest(
      candidates,
      config.categories,
      locale,
      "GEMINI_API_KEY is not set; running in direct RSS mode."
    );
  }

  const itemsById = new Map(candidates.map((item) => [item.id, item]));
  const validCatIds = new Set(config.categories.map((c) => c.id));
  const digestSchema = buildDigestSchema(locale);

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
    locale.promptPersona,
    `Target output language: ${locale.languageNameNative} (${locale.languageNameEn}).`,
    "STRICT RULES:",
    "1. Use ONLY the provided candidate news list. NEVER fabricate news, URLs, numbers, or claims.",
    "2. Every output item and highlight MUST reference an exact existing `id` from the candidate list.",
    "3. Deduplicate overlapping stories by choosing the most authoritative / primary source.",
    `4. TITLE TRANSLATION (CRITICAL): ${locale.promptStrictTranslationRule}`,
    `5. SUMMARY: ${locale.promptSummaryRule}`,
    "6. Keep a balanced distribution across all 6 categories (ai, cloud, infra, security, dev, bigtech).",
  ].join("\n");

  const userPrompt = [
    `Select ~${targetCount} highest-value IT news stories from the candidate list below and produce the digest strictly in ${locale.languageNameNative} (${locale.languageNameEn}).`,
    `Remember: EVERY foreign-language title MUST be fully translated into natural ${locale.languageNameNative} in both 'items[].title' and 'highlights[].headline'.`,
    "",
    "Candidate list (JSON):",
    JSON.stringify(promptItems),
  ].join("\n");

  const modelsToTry = model === FALLBACK_MODEL ? [model] : [model, FALLBACK_MODEL];
  let lastError = null;

  for (const currentModel of modelsToTry) {
    try {
      console.log(
        `[summarizer] Calling Gemini API (model=${currentModel}, lang=${locale.code}, candidates=${promptItems.length})...`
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
            schema: digestSchema,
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
          title: (entry.title || original.title).trim(),
          originalTitle: original.title,
          summary: (entry.summary || original.snippet || "").trim(),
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
          headline: (hl.headline || matchedItem?.title || original.title).trim(),
          reason: (hl.reason || matchedItem?.summary || "").trim(),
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
        editorialIntro: (parsed.editorial_intro || "").trim(),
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
    locale,
    `Gemini API error: ${lastError?.message}`
  );
}
