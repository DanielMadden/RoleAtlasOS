import { UpstreamError } from "./network";
import type { EnabledSourceId } from "./types";

const REMOTIVE_KEY = "source-rate:remotive";
const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;
let limiterQueue: Promise<void> = Promise.resolve();

export function remotiveRetryAt(timestamps: number[], now: number): number | undefined {
  const recentDay = timestamps.filter((value) => Number.isFinite(value) && value > now - DAY_MS).sort((a, b) => a - b);
  if (recentDay.length >= 4) return recentDay[0]! + DAY_MS;
  const recentMinute = recentDay.filter((value) => value > now - MINUTE_MS);
  if (recentMinute.length >= 2) return recentMinute[0]! + MINUTE_MS;
  return undefined;
}

export async function reserveSourceRequest(sourceId: EnabledSourceId, now = Date.now()): Promise<void> {
  if (sourceId !== "remotive") return;

  const previous = limiterQueue;
  let release!: () => void;
  limiterQueue = new Promise<void>((resolve) => { release = resolve; });
  await previous;
  try {
    const stored = await chrome.storage.local.get({ [REMOTIVE_KEY]: [] });
    const timestamps = Array.isArray(stored[REMOTIVE_KEY])
      ? stored[REMOTIVE_KEY].filter((value: unknown): value is number => typeof value === "number" && Number.isFinite(value))
      : [];
    const retryAt = remotiveRetryAt(timestamps, now);
    if (retryAt !== undefined) {
      throw new UpstreamError(
        "Remotive's public API limit has been reached.",
        429,
        new Date(retryAt).toISOString()
      );
    }
    await chrome.storage.local.set({ [REMOTIVE_KEY]: [...timestamps.filter((value) => value > now - DAY_MS), now] });
  } finally {
    release();
  }
}
