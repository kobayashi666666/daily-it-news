import { GoogleGenAI } from "@google/genai";

const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const FALLBACK_MODEL = "gemini-4-hydrogen";
const API_TIMEOUT_MS = 90_000;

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
            impact_tag: {
              type: "string",
              description: `A short 2-6 character tag in ${lang} indicating why it matters (e.g. 実務注目, 重要更新, セキュリティ警告, 注目OSS, 新技術).`,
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
          required: ["id", "category", "impact_tag", "title", "summary"],
        },
      },
    },
    required: ["editorial_intro", "highlights", "items"],
  };
}

function buildWeeklySchema(locale) {
  const lang = locale.languageNameNative;
  return {
    type: "object",
    properties: {
      weekly_intro: {
        type: "string",
        description: `A 3-4 sentence executive recap of this week's global IT industry in ${lang}.`,
      },
      trends: {
        type: "array",
        description: `3 to 5 major overarching technical/industry trends observed this week in ${lang}.`,
        items: {
          type: "object",
          properties: {
            theme: { type: "string", description: `Trend title in ${lang}.` },
            analysis: {
              type: "string",
              description: `2-3 sentences in ${lang} synthesizing why this trend matters and what to watch next week.`,
            },
            related_ids: {
              type: "array",
              items: { type: "string" },
              description: "1-3 exact candidate IDs supporting this trend.",
            },
          },
          required: ["theme", "analysis", "related_ids"],
        },
      },
      top_picks: {
        type: "array",
        description: `Top 8-12 must-read stories from this week (exact candidate IDs).`,
        items: {
          type: "object",
          properties: {
            id: { type: "string" },
            title: { type: "string", description: `Crisp title in ${lang}.` },
            takeaway: { type: "string", description: `1-2 sentence key takeaway in ${lang}.` },
          },
          required: ["id", "title", "takeaway"],
        },
      },
    },
    required: ["weekly_intro", "trends", "top_picks"],
  };
}

export function selectBalancedCandidates(
  candidates,
  categories,
  maxPerCategory = 6,
  maxTotal = 36,
  categoryQuotas = null,
  maxGithubPerCategory = 2
) {
  const buckets = new Map(categories.map((c) => [c.id, []]));
  const githubCountPerCat = new Map(categories.map((c) => [c.id, 0]));
  const quotaFor = (catId) => {
    const q = categoryQuotas && Number(categoryQuotas[catId]);
    return Number.isFinite(q) && q > 0 ? q : maxPerCategory;
  };
  const maxQuota = Math.max(maxPerCategory, ...categories.map((c) => quotaFor(c.id)));

  for (const item of candidates) {
    const bucket = buckets.get(item.category);
    if (!bucket || bucket.length >= quotaFor(item.category)) continue;
    // Cap GitHub repos per category so news media & official blogs stay dominant
    if (item.isTrending) {
      const ghCount = githubCountPerCat.get(item.category) || 0;
      if (ghCount >= maxGithubPerCategory) continue;
      githubCountPerCat.set(item.category, ghCount + 1);
    }
    bucket.push(item);
  }
  const balanced = [];
  for (let i = 0; i < maxQuota; i++) {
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

function buildFallbackDigest(candidates, categories, locale, reason) {
  const validCatIds = new Set(categories.map((c) => c.id));
  const perCategoryLimit = 4;
  const buckets = new Map(categories.map((c) => [c.id, []]));
  const ghPerCat = new Map(categories.map((c) => [c.id, 0]));

  for (const item of candidates) {
    const cat = validCatIds.has(item.category) ? item.category : "bigtech";
    const list = buckets.get(cat);
    if (list.length >= perCategoryLimit) continue;
    if (item.isTrending) {
      const ghCount = ghPerCat.get(cat) || 0;
      if (ghCount >= 2) continue;
      ghPerCat.set(cat, ghCount + 1);
    }
    list.push({
      id: item.id,
      category: cat,
      impactTag: item.isTrending ? locale.ui.trendingLabel : "",
      title: item.title,
      originalTitle: item.title,
      summary: (item.snippet || locale.ui.readOriginal).slice(0, 300),
      url: item.url,
      source: item.source,
      region: item.region,
      publishedAt: item.publishedAt,
      watchlistMatches: item.watchlistMatches || [],
      isTrending: Boolean(item.isTrending),
    });
  }

  const allItems = categories.flatMap((c) => buckets.get(c.id));

  // Pick highlights across DIFFERENT categories (preferring non-GitHub news first)
  const highlights = [];
  for (const cat of categories) {
    if (highlights.length >= 4) break;
    const list = buckets.get(cat.id) || [];
    const pick = list.find((i) => !i.isTrending) || list[0];
    if (pick) {
      highlights.push({
        id: pick.id,
        headline: pick.title,
        reason: pick.summary,
        url: pick.url,
        source: pick.source,
        region: pick.region,
        category: pick.category,
      });
    }
  }

  return {
    mode: "fallback",
    fallbackReason: reason,
    modelUsed: null,
    editorialIntro: locale.ui.fallbackIntro,
    highlights,
    items: allItems,
  };
}

async function callGeminiJson({ apiKey, preferredModel, systemInstruction, userPrompt, schema }) {
  const modelsToTry =
    preferredModel === FALLBACK_MODEL ? [preferredModel] : [preferredModel, FALLBACK_MODEL];
  let lastError = null;

  for (const currentModel of modelsToTry) {
    try {
      console.log(`[summarizer] Calling Gemini API (model=${currentModel})...`);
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
            schema,
          },
        }),
        API_TIMEOUT_MS,
        `Gemini API (${currentModel})`
      );

      console.log(
        `[summarizer] Gemini responded in ${((Date.now() - t0) / 1000).toFixed(1)}s (model=${currentModel})`
      );

      if (!interaction.output_text) {
        throw new Error("Gemini returned empty output_text");
      }
      return { parsed: JSON.parse(interaction.output_text), modelUsed: currentModel };
    } catch (err) {
      lastError = err;
      console.warn(`[summarizer] Attempt with ${currentModel} failed: ${err.message}`);
    }
  }

  throw lastError || new Error("All Gemini API attempts failed");
}

/**
 * Summarize & curate daily fetched items in the target locale using Gemini API.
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
  const categoryQuotas = config.settings?.category_quotas || null;
  const maxGithubPerCat = config.settings?.max_github_per_category ?? 2;
  const balancedCandidates = selectBalancedCandidates(
    candidates,
    config.categories,
    6,
    36,
    categoryQuotas,
    maxGithubPerCat
  );

  const promptItems = balancedCandidates.map((item) => ({
    id: item.id,
    source: item.source,
    region: item.region,
    default_category: item.category,
    watchlist_hits: item.watchlistMatches || [],
    published_at: item.publishedAt,
    title: item.title,
    snippet: (item.snippet || "").slice(0, 180),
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
    "6. Keep a balanced distribution across all 6 categories (ai, cloud, infra, security, dev, bigtech). Highlights MUST span different categories and must NOT all be GitHub repositories.",
  ].join("\n");

  const userPrompt = [
    `Select ~${targetCount} highest-value IT news stories from the candidate list below and produce the digest strictly in ${locale.languageNameNative} (${locale.languageNameEn}).`,
    `Remember: EVERY foreign-language title MUST be fully translated into natural ${locale.languageNameNative} in both 'items[].title' and 'highlights[].headline'.`,
    "",
    "Candidate list (JSON):",
    JSON.stringify(promptItems),
  ].join("\n");

  try {
    const { parsed, modelUsed } = await callGeminiJson({
      apiKey,
      preferredModel: model,
      systemInstruction,
      userPrompt,
      schema: buildDigestSchema(locale),
    });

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
        impactTag: (entry.impact_tag || "").trim(),
        title: (entry.title || original.title).trim(),
        originalTitle: original.title,
        summary: (entry.summary || original.snippet || "").trim(),
        // Locked strictly from real RSS/Trending fetch:
        url: original.url,
        source: original.source,
        region: original.region,
        publishedAt: original.publishedAt,
        watchlistMatches: original.watchlistMatches || [],
        isTrending: Boolean(original.isTrending),
      });
    }

    // Keep watchlist-matched articles pinned at the top within their categories
    verifiedItems.sort((a, b) => {
      const aHit = a.watchlistMatches.length > 0 ? 1 : 0;
      const bHit = b.watchlistMatches.length > 0 ? 1 : 0;
      return bHit - aHit;
    });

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
      modelUsed,
      editorialIntro: (parsed.editorial_intro || "").trim(),
      highlights: verifiedHighlights,
      items: verifiedItems,
    };
  } catch (err) {
    console.warn(`[summarizer] Daily Gemini summarization failed, falling back: ${err.message}`);
    return buildFallbackDigest(
      candidates,
      config.categories,
      locale,
      `Gemini API error: ${err.message}`
    );
  }
}

/**
 * Synthesize a Weekly Trend Recap from the past 7 days of verified archive items.
 */
export async function summarizeWeeklyWithGemini(weekItems, locale) {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  const model = (process.env.GEMINI_MODEL || DEFAULT_MODEL).trim();

  const indexed = weekItems.slice(0, 80).map((item, idx) => ({
    id: `w_${idx + 1}`,
    ...item,
  }));
  const byId = new Map(indexed.map((i) => [i.id, i]));

  const fallback = (reason) => ({
    mode: "fallback",
    fallbackReason: reason,
    modelUsed: null,
    weeklyIntro: locale.ui.fallbackIntro,
    trends: [],
    topPicks: indexed.slice(0, 10).map((item) => ({
      id: item.id,
      title: item.title,
      takeaway: item.summary,
      url: item.url,
      source: item.source,
      date: item.date,
      category: item.category,
    })),
  });

  if (!indexed.length) {
    return fallback("No archived articles found in the past 7 days.");
  }
  if (!apiKey) {
    return fallback("GEMINI_API_KEY is not set; weekly recap generated directly from archive.");
  }

  const systemInstruction = [
    locale.promptPersona,
    `Target output language: ${locale.languageNameNative} (${locale.languageNameEn}).`,
    "Synthesize a high-signal Weekly IT Industry Trend Recap strictly from the provided 7-day archive.",
    "STRICT RULES:",
    "1. NEVER fabricate news, URLs, or claims not present in the archive.",
    "2. Every `related_ids` and `top_picks[].id` MUST reference an exact `id` from the provided list.",
    `3. Write all themes, analyses, titles, and takeaways in natural ${locale.languageNameNative}.`,
  ].join("\n");

  const userPrompt = [
    `Analyze the past 7 days of IT news (${indexed.length} items) and produce a concise Weekly Trend Recap in ${locale.languageNameNative}.`,
    JSON.stringify(
      indexed.map((i) => ({
        id: i.id,
        date: i.date,
        category: i.category,
        source: i.source,
        title: i.title,
        summary: (i.summary || "").slice(0, 200),
      }))
    ),
  ].join("\n\n");

  try {
    const { parsed, modelUsed } = await callGeminiJson({
      apiKey,
      preferredModel: model,
      systemInstruction,
      userPrompt,
      schema: buildWeeklySchema(locale),
    });

    const trends = (parsed.trends || []).map((t) => ({
      theme: (t.theme || "").trim(),
      analysis: (t.analysis || "").trim(),
      sources: (t.related_ids || [])
        .map((id) => byId.get(id))
        .filter(Boolean)
        .map((item) => ({ title: item.title, url: item.url, source: item.source, date: item.date })),
    }));

    const seenPickIds = new Set();
    const topPicks = [];
    for (const p of parsed.top_picks || []) {
      const original = byId.get(p.id);
      if (!original || seenPickIds.has(p.id)) continue;
      seenPickIds.add(p.id);
      topPicks.push({
        id: original.id,
        title: (p.title || original.title).trim(),
        takeaway: (p.takeaway || original.summary || "").trim(),
        url: original.url,
        source: original.source,
        date: original.date,
        category: original.category,
      });
    }

    return {
      mode: "ai",
      fallbackReason: null,
      modelUsed,
      weeklyIntro: (parsed.weekly_intro || "").trim(),
      trends,
      topPicks,
    };
  } catch (err) {
    console.warn(`[summarizer] Weekly Gemini summarization failed: ${err.message}`);
    return fallback(`Gemini API error: ${err.message}`);
  }
}
