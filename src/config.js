import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import yaml from "js-yaml";
import { isSafePublicUrl, normalizeUrl } from "./fetcher.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_CONFIG_PATH = path.resolve(__dirname, "..", "config", "feeds.yaml");

const DEFAULT_SETTINGS = {
  language: "ja",
  timezone: "Asia/Tokyo",
  lookback_hours: 36,
  fetch_concurrency: 8,
  max_items_per_feed: 6,
  target_total_items: 20,
  max_total_items: 22,
  max_github_per_category: 2,
  seen_retention_days: 14,
  search_index_retention_days: 180,
  health_alert_threshold_days: 3,
  enable_github_trending: true,
  github_trending_limit: 12,
  enable_github_topic_radar: true,
  enable_content_enrichment: true,
};

/**
 * Load and normalize config/feeds.yaml with safe production defaults.
 */
export function loadConfig(configPath = DEFAULT_CONFIG_PATH) {
  const raw = fs.readFileSync(configPath, "utf8");
  const parsed = yaml.load(raw);
  if (!parsed || typeof parsed !== "object") {
    throw new Error(`Invalid YAML configuration object in ${configPath}`);
  }
  return {
    ...parsed,
    settings: {
      ...DEFAULT_SETTINGS,
      ...(parsed.settings || {}),
    },
    watchlist: Array.isArray(parsed.watchlist) ? parsed.watchlist : [],
    mute_keywords: Array.isArray(parsed.mute_keywords) ? parsed.mute_keywords : [],
    categories: Array.isArray(parsed.categories) ? parsed.categories : [],
    feeds: Array.isArray(parsed.feeds) ? parsed.feeds : [],
  };
}

/**
 * Validate loaded configuration object. Used by both runtime checks and `npm run doctor`.
 */
export function validateConfig(config) {
  const errors = [];
  const warnings = [];
  const feeds = Array.isArray(config?.feeds) ? config.feeds : [];
  const categories = Array.isArray(config?.categories) ? config.categories : [];
  const validCatIds = new Set(categories.map((c) => c.id));

  if (!feeds.length) {
    errors.push("No feeds configured.");
  } else {
    const invalidFeeds = feeds.filter(
      (f) => !f?.name || !isSafePublicUrl(f?.url) || !f?.category
    );
    if (invalidFeeds.length) {
      errors.push(
        `${invalidFeeds.length} invalid or unsafe feed entries: ${invalidFeeds
          .map((f) => f?.name || "(unnamed)")
          .join(", ")}`
      );
    }

    const seenNames = new Set();
    const dupNames = [];
    const seenUrls = new Set();
    const dupUrls = [];
    for (const f of feeds) {
      const name = String(f?.name || "").trim();
      if (name) {
        if (seenNames.has(name)) dupNames.push(name);
        seenNames.add(name);
      }
      const normUrl = normalizeUrl(f?.url || "");
      if (normUrl) {
        if (seenUrls.has(normUrl)) dupUrls.push(normUrl);
        seenUrls.add(normUrl);
      }
    }
    if (dupNames.length) {
      warnings.push(`Duplicate feed names: ${dupNames.join(", ")}`);
    }
    if (dupUrls.length) {
      warnings.push(`Duplicate feed URLs: ${dupUrls.join(", ")}`);
    }

    if (validCatIds.size > 0) {
      const unknownCatFeeds = feeds.filter(
        (f) => f?.category && !validCatIds.has(f.category)
      );
      if (unknownCatFeeds.length) {
        warnings.push(
          `${unknownCatFeeds.length} feeds reference undeclared categories: ${unknownCatFeeds
            .map((f) => `${f.name} (${f.category})`)
            .join(", ")}`
        );
      }
    }
  }

  const quotas = config?.settings?.category_quotas || {};
  const quotaSum = Object.values(quotas).reduce((sum, v) => sum + (Number(v) || 0), 0);
  if (quotaSum > 40) {
    warnings.push(
      `category_quotas sum=${quotaSum} (>40 may slow free LLM tiers).`
    );
  }

  const maxTotal = Number(config?.settings?.max_total_items || 0);
  const targetTotal = Number(config?.settings?.target_total_items || 0);
  if (maxTotal > 0 && targetTotal > maxTotal) {
    warnings.push(
      `target_total_items (${targetTotal}) exceeds max_total_items (${maxTotal}).`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    stats: {
      feedCount: feeds.length,
      categoryCount: categories.length,
      watchlistCount: (config?.watchlist || []).length,
      muteCount: (config?.mute_keywords || []).length,
      quotaSum,
    },
  };
}
