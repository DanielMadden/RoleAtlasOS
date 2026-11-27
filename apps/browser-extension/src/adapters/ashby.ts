import type { DiscoveryAdapter, NormalizedJob } from "../core/types";
import { cleanText, safeHttpsUrl, validateConfig, validateQuery } from "../core/validation";
import { normalizedId, staticPage } from "./shared";

export const ashbyAdapter: DiscoveryAdapter = {
  id: "ashby",
  version: 1,
  validateConfig: (config) => validateConfig(config, true),
  async search(rawQuery, rawConfig, cursor, context) {
    const query = validateQuery(rawQuery);
    const config = this.validateConfig(rawConfig);
    if (context.snapshot) return staticPage(context.snapshot, query, cursor);
    const url = new URL(`https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(config.boardKey)}`);
    url.searchParams.set("includeCompensation", "true");
    const payload = (await context.fetchJson(url, { maxBytes: 10_000_000 })) as Record<string, unknown>;
    if (!Array.isArray(payload.jobs)) throw new Error("Ashby response is missing jobs.");
    const jobs = payload.jobs.map((value) => normalize(value, config.boardKey)).filter((job): job is NormalizedJob => job !== null);
    return staticPage(jobs, query, cursor);
  }
};

function normalize(value: unknown, boardKey: string): NormalizedJob | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  if (item.isListed === false) return null;
  const canonicalUrl = safeHttpsUrl(item.jobUrl, ["ashbyhq.com"]);
  const key = normalizedId("ashby", canonicalUrl);
  const title = cleanText(item.title, 240);
  if (!key || !canonicalUrl || !title) return null;
  const workplace = cleanText(item.workplaceType, 40);
  const compensation = item.compensation && typeof item.compensation === "object" ? item.compensation as Record<string, unknown> : {};
  return {
    ...key,
    sourceId: "ashby",
    title,
    company: boardKey,
    canonicalUrl,
    applyUrl: safeHttpsUrl(item.applyUrl, ["ashbyhq.com"]),
    locationText: cleanText(item.location, 160) || undefined,
    remoteStatus: workplace === "Remote" ? "remote" : workplace === "Hybrid" ? "hybrid" : workplace === "OnSite" ? "on_site" : "unknown",
    employmentTypes: cleanText(item.employmentType, 80) ? [cleanText(item.employmentType, 80)] : [],
    categories: [cleanText(item.department, 120), cleanText(item.team, 120)].filter(Boolean),
    summary: cleanText(item.descriptionPlain, 700) || undefined,
    publishedAt: cleanText(item.publishedAt, 80) || undefined,
    salaryText: cleanText(compensation.scrapeableCompensationSalarySummary, 120) || cleanText(compensation.compensationTierSummary, 120) || undefined,
    attributionLabel: "Ashby",
    attributionUrl: "https://www.ashbyhq.com"
  };
}
