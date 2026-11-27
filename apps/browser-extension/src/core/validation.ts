import type { NormalizedJob, ProviderCursor, SearchQuery, SourceConfig } from "./types";

const MAX_CURSOR_LENGTH = 8_192;
const MAX_JOBS_PER_SNAPSHOT = 2_000;

export function cleanText(value: unknown, maxLength: number): string {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, maxLength) : "";
}

export function stripHtml(value: unknown, maxLength = 1_200): string {
  return cleanText(typeof value === "string" ? value.replace(/<[^>]*>/g, " ") : "", maxLength);
}

export function safeNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

export function safeHttpsUrl(value: unknown, allowedSuffixes?: readonly string[]): string | undefined {
  if (typeof value !== "string") return undefined;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return undefined;
    if (allowedSuffixes?.length && !allowedSuffixes.some((suffix) => url.hostname === suffix || url.hostname.endsWith(`.${suffix}`))) {
      return undefined;
    }
    return url.toString();
  } catch {
    return undefined;
  }
}

export function validateQuery(input: SearchQuery): SearchQuery {
  if (!input || typeof input !== "object") throw new Error("Invalid search query.");
  return {
    keywords: cleanText(input.keywords, 240),
    geo: cleanText(input.geo, 100),
    category: cleanText(input.category, 100),
    pageSize: Math.min(50, Math.max(1, Number.isFinite(input.pageSize) ? Math.trunc(input.pageSize) : 20))
  };
}

export function validateConfig(input: SourceConfig, required: boolean): SourceConfig {
  const boardKey = cleanText(input?.boardKey, 120);
  if (required && !boardKey) throw new Error("This source requires an employer board identifier.");
  if (boardKey && !/^[A-Za-z0-9_-]+$/.test(boardKey)) throw new Error("Board identifiers may use letters, numbers, underscores, and hyphens.");
  return { boardKey };
}

export function validateCursor(cursor: ProviderCursor | undefined): ProviderCursor | undefined {
  if (!cursor) return undefined;
  if (cursor.kind === "done") return cursor;
  if (cursor.kind === "opaque") {
    if (!cursor.value || cursor.value.length > MAX_CURSOR_LENGTH) throw new Error("Invalid pagination cursor.");
    return cursor;
  }
  if (!Number.isSafeInteger(cursor.value) || cursor.value < 0 || cursor.value > 1_000_000) {
    throw new Error("Invalid pagination cursor.");
  }
  return cursor;
}

export function keywordTerms(value: string): string[] {
  return value
    .split(",")
    .map((term) => cleanText(term, 100).toLowerCase())
    .filter(Boolean)
    .slice(0, 12);
}

export function matchesQuery(job: NormalizedJob, query: SearchQuery): boolean {
  const terms = keywordTerms(query.keywords);
  const haystack = [job.title, job.company, job.summary, ...job.categories].filter(Boolean).join(" ").toLowerCase();
  const keywordMatch = terms.length === 0 || terms.some((term) => haystack.includes(term));
  const geo = query.geo.toLowerCase();
  const location = (job.locationText ?? "").toLowerCase();
  const geoAliases = [geo];
  if (["usa", "us", "u.s.", "united states"].includes(geo)) geoAliases.push("usa", "u.s.", "united states", "us only");
  const geoMatch = !geo || geoAliases.some((term) => location.includes(term)) || /\b(worldwide|anywhere|global)\b/.test(location);
  const category = query.category.toLowerCase();
  const categoryMatch = !category || job.categories.some((entry) => entry.toLowerCase().includes(category));
  return keywordMatch && geoMatch && categoryMatch;
}

export function pageSnapshot(snapshot: NormalizedJob[], query: SearchQuery, cursor?: ProviderCursor): { jobs: NormalizedJob[]; next: ProviderCursor; snapshot: NormalizedJob[] } {
  const filtered = snapshot.filter((job) => matchesQuery(job, query)).slice(0, MAX_JOBS_PER_SNAPSHOT);
  const offset = cursor?.kind === "client" ? cursor.value : 0;
  const jobs = filtered.slice(offset, offset + query.pageSize);
  const nextOffset = offset + jobs.length;
  return {
    jobs,
    next: nextOffset < filtered.length ? { kind: "client", value: nextOffset } : { kind: "done" },
    snapshot: filtered
  };
}

export function dedupeJobs(jobs: NormalizedJob[]): NormalizedJob[] {
  const seen = new Set<string>();
  return jobs.filter((job) => {
    if (seen.has(job.id)) return false;
    seen.add(job.id);
    return true;
  });
}
