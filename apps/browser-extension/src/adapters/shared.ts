import type { AdapterPage, EnabledSourceId, NormalizedJob, RemoteStatus, SearchQuery } from "../core/types";
import { cleanText, pageSnapshot, safeNumber } from "../core/validation";

export function normalizedId(sourceId: EnabledSourceId, externalId: unknown): { id: string; externalId: string } | null {
  const value = cleanText(String(externalId ?? ""), 300);
  return value ? { id: `${sourceId}:${value}`, externalId: value } : null;
}

export function stringArray(value: unknown, maxItems = 20): string[] {
  return Array.isArray(value)
    ? value.map((entry) => cleanText(entry, 120)).filter(Boolean).slice(0, maxItems)
    : [];
}

export function salaryRange(min: unknown, max: unknown, currency?: unknown, period?: unknown): string | undefined {
  const low = safeNumber(min);
  const high = safeNumber(max);
  if (low === undefined && high === undefined) return undefined;
  const range = [low, high].filter((value): value is number => value !== undefined).map((value) => value.toLocaleString("en-US")).join("–");
  return [cleanText(currency, 12), range, cleanText(period, 30)].filter(Boolean).join(" ");
}

export function remoteFromText(...values: unknown[]): RemoteStatus {
  const text = values.map((value) => cleanText(value, 500).toLowerCase()).join(" ");
  if (/\bhybrid\b/.test(text)) return "hybrid";
  if (/\b(on[ -]?site|in[ -]?office)\b/.test(text)) return "on_site";
  if (/\b(remote|worldwide|anywhere)\b/.test(text)) return "remote";
  return "unknown";
}

export function staticPage(jobs: NormalizedJob[], query: SearchQuery, cursor: Parameters<typeof pageSnapshot>[2]): AdapterPage {
  return pageSnapshot(jobs, query, cursor);
}
