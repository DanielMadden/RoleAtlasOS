import type { JobicyJob, JobicyPage, SearchFilters } from "./types";

const JOBICY_ENDPOINT = "https://jobicy.com/api/jobs";
export const MAX_CURSOR_LENGTH = 8_192;

function cleanFilter(value: string, maxLength = 120): string {
  return value.trim().replace(/\s+/g, " ").slice(0, maxLength);
}

export function validateFilters(input: SearchFilters): SearchFilters {
  const count = Number.isFinite(input.count) ? Math.trunc(input.count) : 20;
  return {
    tag: cleanFilter(input.tag),
    geo: cleanFilter(input.geo, 80).toLowerCase(),
    industry: cleanFilter(input.industry, 80).toLowerCase(),
    count: Math.min(50, Math.max(1, count))
  };
}

export function buildJobicyUrl(filters: SearchFilters, cursor?: string): URL {
  const valid = validateFilters(filters);
  const url = new URL(JOBICY_ENDPOINT);
  url.searchParams.set("count", String(valid.count));
  if (valid.tag) url.searchParams.set("tag", valid.tag);
  if (valid.geo) url.searchParams.set("geo", valid.geo);
  if (valid.industry) url.searchParams.set("industry", valid.industry);
  if (cursor) {
    if (cursor.length > MAX_CURSOR_LENGTH) throw new Error("Jobicy cursor is too long.");
    url.searchParams.set("cursor", cursor);
  }
  return url;
}

function isAllowedJobUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === "jobicy.com";
  } catch {
    return false;
  }
}

function normalizeJob(value: unknown): JobicyJob | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  if (!Number.isSafeInteger(item.id) || typeof item.jobTitle !== "string") return null;
  if (typeof item.companyName !== "string" || !isAllowedJobUrl(item.url)) return null;

  return {
    id: item.id as number,
    url: item.url,
    jobTitle: item.jobTitle.slice(0, 240),
    companyName: item.companyName.slice(0, 240),
    jobGeo: typeof item.jobGeo === "string" ? item.jobGeo.slice(0, 160) : undefined,
    jobType: Array.isArray(item.jobType)
      ? item.jobType.filter((entry): entry is string => typeof entry === "string").slice(0, 8)
      : undefined,
    jobExcerpt: typeof item.jobExcerpt === "string" ? item.jobExcerpt.slice(0, 700) : undefined,
    pubDate: typeof item.pubDate === "string" ? item.pubDate : undefined,
    salaryMin: typeof item.salaryMin === "number" ? item.salaryMin : undefined,
    salaryMax: typeof item.salaryMax === "number" ? item.salaryMax : undefined,
    salaryCurrency: typeof item.salaryCurrency === "string" ? item.salaryCurrency : undefined,
    salaryPeriod: typeof item.salaryPeriod === "string" ? item.salaryPeriod : undefined
  };
}

export function parseJobicyPage(value: unknown): JobicyPage {
  if (!value || typeof value !== "object") throw new Error("Jobicy returned an invalid response.");
  const payload = value as Record<string, unknown>;
  if (!Array.isArray(payload.jobs)) throw new Error("Jobicy response did not include a jobs array.");

  const jobs = payload.jobs.map(normalizeJob).filter((job): job is JobicyJob => job !== null);
  const nextCursor = typeof payload.nextCursor === "string" ? payload.nextCursor : null;
  const hasMore = payload.hasMore === true && nextCursor !== null;
  return { jobs, nextCursor, hasMore };
}
