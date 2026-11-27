import type { DiscoveryAdapter, NormalizedJob } from "../core/types";
import { cleanText, safeHttpsUrl, validateConfig, validateCursor, validateQuery } from "../core/validation";
import { normalizedId, salaryRange, stringArray } from "./shared";

export const jobicyAdapter: DiscoveryAdapter = {
  id: "jobicy",
  version: 1,
  validateConfig: (config) => validateConfig(config, false),
  async search(rawQuery, config, rawCursor, context) {
    validateConfig(config, false);
    const query = validateQuery(rawQuery);
    const cursor = validateCursor(rawCursor);
    if (cursor && cursor.kind !== "opaque") throw new Error("Invalid Jobicy cursor.");
    const url = new URL("https://jobicy.com/api/jobs");
    url.searchParams.set("count", String(query.pageSize));
    if (query.keywords) url.searchParams.set("tag", query.keywords);
    if (query.geo) url.searchParams.set("geo", query.geo.toLowerCase());
    if (query.category) url.searchParams.set("industry", query.category.toLowerCase());
    if (cursor?.kind === "opaque") url.searchParams.set("cursor", cursor.value);
    const payload = (await context.fetchJson(url)) as Record<string, unknown>;
    if (!Array.isArray(payload.jobs)) throw new Error("Jobicy response is missing jobs.");
    const jobs = payload.jobs.map(normalize).filter((job): job is NormalizedJob => job !== null);
    const nextCursor = typeof payload.nextCursor === "string" && payload.hasMore === true ? payload.nextCursor : null;
    return { jobs, next: nextCursor ? { kind: "opaque", value: nextCursor } : { kind: "done" } };
  }
};

function normalize(value: unknown): NormalizedJob | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const key = normalizedId("jobicy", item.id);
  const canonicalUrl = safeHttpsUrl(item.url, ["jobicy.com"]);
  const title = cleanText(item.jobTitle, 240);
  const company = cleanText(item.companyName, 240);
  if (!key || !canonicalUrl || !title || !company) return null;
  return {
    ...key,
    sourceId: "jobicy",
    title,
    company,
    canonicalUrl,
    locationText: cleanText(item.jobGeo, 160) || undefined,
    remoteStatus: "remote",
    employmentTypes: stringArray(item.jobType),
    categories: stringArray(item.jobIndustry),
    summary: cleanText(item.jobExcerpt, 700) || undefined,
    publishedAt: cleanText(item.pubDate, 80) || undefined,
    salaryText: salaryRange(item.salaryMin, item.salaryMax, item.salaryCurrency, item.salaryPeriod),
    attributionLabel: "Jobicy",
    attributionUrl: "https://jobicy.com"
  };
}
