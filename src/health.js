import fs from "node:fs";
import path from "node:path";

function readJsonSafe(filePath, fallback) {
  if (!fs.existsSync(filePath)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

function writeJsonSafe(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + "\n", "utf8");
}

/**
 * Track consecutive RSS feed failures, uptime, and fetch contribution telemetry across daily runs.
 * Returns feeds that have failed >= alertThresholdDays times consecutively.
 */
export function updateFeedHealth(
  healthFilePath,
  feedConfigs,
  failedFeeds,
  alertThresholdDays = 3,
  persist = true,
  feedDetails = []
) {
  const state = readJsonSafe(healthFilePath, {});
  const failedByName = new Map(failedFeeds.map((f) => [f.name, f.error]));
  const detailsByName = new Map((feedDetails || []).map((d) => [d.name, d]));
  const nowIso = new Date().toISOString();
  const nextState = {};
  const alerts = [];

  for (const feed of feedConfigs) {
    const prev = state[feed.name] || {
      consecutiveFailures: 0,
      lastOkAt: null,
      lastError: null,
      totalRuns: 0,
      totalSuccesses: 0,
    };
    const detail = detailsByName.get(feed.name);
    const totalRuns = (prev.totalRuns || 0) + 1;

    if (failedByName.has(feed.name)) {
      const count = (prev.consecutiveFailures || 0) + 1;
      const err = failedByName.get(feed.name);
      nextState[feed.name] = {
        consecutiveFailures: count,
        lastOkAt: prev.lastOkAt,
        lastError: err,
        lastCheckedAt: nowIso,
        totalRuns,
        totalSuccesses: prev.totalSuccesses || 0,
        lastFetchedCount: 0,
        lastDurationMs: detail?.durationMs ?? null,
      };
      if (count >= alertThresholdDays) {
        alerts.push({ name: feed.name, consecutiveFailures: count, lastError: err });
      }
    } else {
      nextState[feed.name] = {
        consecutiveFailures: 0,
        lastOkAt: nowIso,
        lastError: null,
        lastCheckedAt: nowIso,
        totalRuns,
        totalSuccesses: (prev.totalSuccesses || 0) + 1,
        lastFetchedCount: detail?.fetchedCount ?? 0,
        lastDurationMs: detail?.durationMs ?? null,
      };
    }
  }

  if (persist) {
    writeJsonSafe(healthFilePath, nextState);
  }

  return { state: nextState, alerts };
}

/**
 * Idempotency guard to prevent accidental duplicate deliveries on scheduled runs.
 * Manual runs (workflow_dispatch or local) bypass this lock intentionally.
 */
export function hasAlreadyDelivered(stateFilePath, deliveryKey) {
  const state = readJsonSafe(stateFilePath, {});
  return Boolean(state[deliveryKey]);
}

export function recordDelivery(stateFilePath, deliveryKey, meta = {}) {
  const state = readJsonSafe(stateFilePath, {});
  state[deliveryKey] = {
    deliveredAt: new Date().toISOString(),
    ...meta,
  };
  // Keep only the most recent 60 delivery records
  const entries = Object.entries(state).slice(-60);
  writeJsonSafe(stateFilePath, Object.fromEntries(entries));
}
