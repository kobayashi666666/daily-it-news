import { GoogleGenAI } from "@google/genai";

const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const FALLBACK_MODEL = "gemini-4-hydrogen";
const DEFAULT_OPENAI_BASE_URL = "https://api.openai.com/v1";
const DEFAULT_OPENAI_MODEL = "gpt-4o-mini";
const API_TIMEOUT_MS = 90_000;

/**
 * Resolve configured LLM providers in priority order.
 * Supports Google Gemini (GEMINI_API_KEY) and any OpenAI-compatible endpoint
 * (DeepSeek, OpenAI, OpenRouter, SiliconFlow, Groq, etc. via LLM_API_KEY / OPENAI_API_KEY).
 */
export function resolveLlmProviders(env = process.env) {
  const geminiKey = (env.GEMINI_API_KEY || "").trim();
  const geminiModel = (env.GEMINI_MODEL || DEFAULT_MODEL).trim();
  const openaiKey = (env.LLM_API_KEY || env.OPENAI_API_KEY || "").trim();
  const openaiBaseUrl = (env.LLM_BASE_URL || env.OPENAI_BASE_URL || DEFAULT_OPENAI_BASE_URL)
    .trim()
    .replace(/\/$/, "");
  const openaiModel = (env.LLM_MODEL || env.OPENAI_MODEL || DEFAULT_OPENAI_MODEL).trim();
  const preferred = (env.LLM_PROVIDER || "").trim().toLowerCase();

  const providers = [];
  const geminiCfg = geminiKey ? { type: "gemini", apiKey: geminiKey, model: geminiModel } : null;
  const openaiCfg = openaiKey
    ? { type: "openai", apiKey: openaiKey, baseUrl: openaiBaseUrl, model: openaiModel }
    : null;

  if (preferred === "openai" || preferred === "openai-compatible") {
    if (openaiCfg) providers.push(openaiCfg);
    if (geminiCfg) providers.push(geminiCfg);
  } else {
    if (geminiCfg) providers.push(geminiCfg);
    if (openaiCfg) providers.push(openaiCfg);
  }
  return providers;
}

function stripJsonFence(raw) {
  const trimmed = String(raw || "").trim();
  const match = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = match ? match[1].trim() : trimmed;
  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return candidate.slice(firstBrace, lastBrace + 1);
  }
  return candidate;
}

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

export function buildDigestSchema(locale, maxTotal = 22) {
  const lang = locale.languageNameNative;
  const safeMaxTotal = Math.max(1, Number(maxTotal) || 22);
  return {
    type: "object",
    properties: {
      editorial_intro: {
        type: "string",
        description: `A concise 2-3 sentence overview of today's IT & tech landscape written strictly in ${lang}.`,
      },
      highlights: {
        type: "array",
        minItems: 3,
        maxItems: 5,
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
        maxItems: safeMaxTotal,
        description: `Curated news list grouped across the 6 categories (up to ${safeMaxTotal} items).`,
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

/**
 * Enforce a hard editorial cap on curated digest items while preserving
 * highlight picks, watchlist matches, and balanced representation across categories.
 */
export function capAndBalanceDigestItems(
  items,
  categories,
  highlightIds = new Set(),
  maxTotal = 22
) {
  if (!Array.isArray(items) || items.length <= maxTotal) {
    return Array.isArray(items) ? items : [];
  }

  const chosenIds = new Set();
  const pick = (item) => {
    if (chosenIds.has(item.id) || chosenIds.size >= maxTotal) return;
    chosenIds.add(item.id);
  };

  // Priority 1: Highlighted stories
  for (const item of items) {
    if (highlightIds.has(item.id)) pick(item);
  }

  // Priority 2: Watchlist-matched stories (round-robin across categories)
  const catOrder = categories.map((c) => c.id);
  const byCat = new Map(catOrder.map((id) => [id, []]));
  for (const item of items) {
    if (!byCat.has(item.category)) byCat.set(item.category, []);
    byCat.get(item.category).push(item);
  }
  const allCats = Array.from(byCat.keys());

  const maxWatched = Math.max(
    0,
    ...allCats.map(
      (id) => byCat.get(id).filter((i) => !chosenIds.has(i.id) && (i.watchlistMatches || []).length > 0).length
    )
  );
  for (let round = 0; round < maxWatched && chosenIds.size < maxTotal; round++) {
    for (const catId of allCats) {
      const watched = byCat
        .get(catId)
        .filter((i) => !chosenIds.has(i.id) && (i.watchlistMatches || []).length > 0);
      if (watched[0]) pick(watched[0]);
      if (chosenIds.size >= maxTotal) break;
    }
  }

  // Priority 3: Remaining items round-robin across categories
  const maxRemaining = Math.max(
    0,
    ...allCats.map((id) => byCat.get(id).filter((i) => !chosenIds.has(i.id)).length)
  );
  for (let round = 0; round < maxRemaining && chosenIds.size < maxTotal; round++) {
    for (const catId of allCats) {
      const rem = byCat.get(catId).filter((i) => !chosenIds.has(i.id));
      if (rem[0]) pick(rem[0]);
      if (chosenIds.size >= maxTotal) break;
    }
  }

  // Preserve original ordering (watchlist items stay pinned at the top of each category)
  return items.filter((item) => chosenIds.has(item.id));
}

function buildFallbackDigest(candidates, categories, locale, reason, settings = {}) {
  const validCatIds = new Set(categories.map((c) => c.id));
  const categoryQuotas = settings.category_quotas || null;
  const maxGithubPerCat = settings.max_github_per_category ?? 2;
  const maxTotal = settings.max_total_items ?? 22;
  const buckets = new Map(categories.map((c) => [c.id, []]));
  const ghPerCat = new Map(categories.map((c) => [c.id, 0]));
  const quotaFor = (catId) => {
    const q = categoryQuotas && Number(categoryQuotas[catId]);
    return Number.isFinite(q) && q > 0 ? Math.min(q, 5) : 4;
  };

  for (const item of candidates) {
    const cat = validCatIds.has(item.category) ? item.category : "bigtech";
    const list = buckets.get(cat);
    if (list.length >= quotaFor(cat)) continue;
    if (item.isTrending) {
      const ghCount = ghPerCat.get(cat) || 0;
      if (ghCount >= maxGithubPerCat) continue;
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

  const rawAllItems = categories.flatMap((c) => buckets.get(c.id));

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

  const highlightIds = new Set(highlights.map((h) => h.id));
  const allItems = capAndBalanceDigestItems(rawAllItems, categories, highlightIds, maxTotal);

  return {
    mode: "fallback",
    fallbackReason: reason,
    modelUsed: null,
    editorialIntro: locale.ui.fallbackIntro,
    highlights,
    items: allItems,
  };
}

function isTransientGeminiError(err) {
  const msg = String(err?.message || "").toLowerCase();
  return (
    msg.includes("429") ||
    msg.includes("503") ||
    msg.includes("500") ||
    msg.includes("timed out") ||
    msg.includes("resource_exhausted") ||
    msg.includes("unavailable")
  );
}

async function callGeminiJson({ apiKey, preferredModel, systemInstruction, userPrompt, schema }) {
  const modelsToTry =
    preferredModel === FALLBACK_MODEL ? [preferredModel] : [preferredModel, FALLBACK_MODEL];
  const ai = new GoogleGenAI({ apiKey });
  let lastError = null;

  for (const currentModel of modelsToTry) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        console.log(
          `[summarizer] Calling Gemini API (model=${currentModel}, attempt=${attempt})...`
        );
        const t0 = Date.now();
        const interaction = await withTimeout(
          ai.interactions.create({
            model: currentModel,
            system_instruction: systemInstruction,
            input: userPrompt,
            store: false,
            generation_config: {
              thinking_level: "minimal",
              max_output_tokens: 4096,
            },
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
        console.warn(
          `[summarizer] Attempt ${attempt}/2 with ${currentModel} failed: ${err.message}`
        );
        if (attempt === 1 && isTransientGeminiError(err)) {
          await new Promise((r) => setTimeout(r, 1500));
          continue;
        }
        break;
      }
    }
  }

  throw lastError || new Error("All Gemini API attempts failed");
}

async function callOpenAiCompatibleJson({
  apiKey,
  baseUrl,
  model,
  systemInstruction,
  userPrompt,
  schema,
}) {
  const endpoint = `${baseUrl}/chat/completions`;
  console.log(`[summarizer] Calling OpenAI-compatible API (model=${model}, base=${baseUrl})...`);
  const t0 = Date.now();
  const schemaPrompt = `${systemInstruction}\n\nRespond ONLY with valid JSON strictly matching this JSON Schema:\n${JSON.stringify(schema)}`;

  const postOnce = (useResponseFormat) => {
    const payload = {
      model,
      temperature: 0.2,
      messages: [
        { role: "system", content: schemaPrompt },
        { role: "user", content: userPrompt },
      ],
    };
    if (useResponseFormat) {
      payload.response_format = { type: "json_object" };
    }
    return withTimeout(
      fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(payload),
      }),
      API_TIMEOUT_MS,
      `OpenAI-compatible API (${model})`
    );
  };

  let res = await postOnce(true);
  // Some OpenAI-compatible models reject response_format with HTTP 400; retry cleanly without it
  if (res.status === 400) {
    console.warn(`[summarizer] ${model} rejected response_format (HTTP 400); retrying without it...`);
    res = await postOnce(false);
  }

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status}: ${errBody.slice(0, 200)}`);
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("OpenAI-compatible API returned empty content");
  }
  console.log(
    `[summarizer] OpenAI-compatible API responded in ${((Date.now() - t0) / 1000).toFixed(1)}s (model=${model})`
  );
  return { parsed: JSON.parse(stripJsonFence(content)), modelUsed: model };
}

async function callLlmJson({ providers, systemInstruction, userPrompt, schema }) {
  let lastError = null;
  for (const p of providers) {
    try {
      if (p.type === "gemini") {
        return await callGeminiJson({
          apiKey: p.apiKey,
          preferredModel: p.model,
          systemInstruction,
          userPrompt,
          schema,
        });
      }
      return await callOpenAiCompatibleJson({
        apiKey: p.apiKey,
        baseUrl: p.baseUrl,
        model: p.model,
        systemInstruction,
        userPrompt,
        schema,
      });
    } catch (err) {
      lastError = err;
      console.warn(`[summarizer] Provider ${p.type} (${p.model}) failed: ${err.message}`);
    }
  }
  throw lastError || new Error("All LLM providers failed");
}

/**
 * Summarize & curate daily fetched items in the target locale using Gemini API.
 */
export async function summarizeWithGemini(candidates, config, locale) {
  const providers = resolveLlmProviders(process.env);
  const targetCount = config.settings?.target_total_items ?? 20;
  const maxTotal = config.settings?.max_total_items ?? Math.max(targetCount + 2, 22);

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

  if (!providers.length) {
    return buildFallbackDigest(
      candidates,
      config.categories,
      locale,
      "No GEMINI_API_KEY or LLM_API_KEY is set; running in direct RSS mode.",
      config.settings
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
    `7. EDITORIAL CURATION (HARD CAP): Filter out low-signal lifestyle pieces, minor gadget trivia, or off-topic human-interest stories. Aim for ~${targetCount} high-value engineering stories and NEVER exceed ${maxTotal} items.`,
  ].join("\n");

  const userPrompt = [
    `Select ~${targetCount} (strict maximum: ${maxTotal}) highest-value IT news stories from the candidate list below and produce the digest strictly in ${locale.languageNameNative} (${locale.languageNameEn}).`,
    `Remember: EVERY foreign-language title MUST be fully translated into natural ${locale.languageNameNative} in both 'items[].title' and 'highlights[].headline'. Discard low-signal or off-topic articles.`,
    "",
    "Candidate list (JSON):",
    JSON.stringify(promptItems),
  ].join("\n");

  try {
    const { parsed, modelUsed } = await callLlmJson({
      providers,
      systemInstruction,
      userPrompt,
      schema: buildDigestSchema(locale, maxTotal),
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

    const highlightIds = new Set(verifiedHighlights.map((h) => h.id));
    const cappedItems = capAndBalanceDigestItems(
      verifiedItems,
      config.categories,
      highlightIds,
      maxTotal
    );

    if (locale.code !== "en") {
      const asciiOnlyTitles = cappedItems.filter(
        (i) => !/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(i.title || "")
      ).length;
      console.log(
        `[summarizer] Quality: items=${cappedItems.length}, highlights=${verifiedHighlights.length}, asciiOnlyTitles=${asciiOnlyTitles}`
      );
    }

    return {
      mode: "ai",
      fallbackReason: null,
      modelUsed,
      editorialIntro: (parsed.editorial_intro || "").trim(),
      highlights: verifiedHighlights,
      items: cappedItems,
    };
  } catch (err) {
    console.warn(`[summarizer] Daily Gemini summarization failed, falling back: ${err.message}`);
    return buildFallbackDigest(
      candidates,
      config.categories,
      locale,
      `Gemini API error: ${err.message}`,
      config.settings
    );
  }
}

/**
 * Synthesize a Weekly Trend Recap from the past 7 days of verified archive items.
 */
export async function summarizeWeeklyWithGemini(weekItems, locale) {
  const providers = resolveLlmProviders(process.env);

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
  if (!providers.length) {
    return fallback("No GEMINI_API_KEY or LLM_API_KEY is set; weekly recap generated directly from archive.");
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
    const { parsed, modelUsed } = await callLlmJson({
      providers,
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
