import type { DiscoveryAdapter, NormalizedJob } from "../core/types";
import { cleanText, safeHttpsUrl, stripHtml, validateConfig, validateQuery } from "../core/validation";
import { normalizedId, staticPage } from "./shared";

export const remotiveAdapter: DiscoveryAdapter = {
  id: "remotive",
  version: 1,
  validateConfig: (config) => validateConfig(config, false),
  async search(rawQuery, config, cursor, context) {
    validateConfig(config, false);
    const query = validateQuery(rawQuery);
    if (context.snapshot) return staticPage(context.snapshot, query, cursor);
    const url = new URL("https://remotive.com/api/remote-jobs");
    if (query.keywords) url.searchParams.set("search", query.keywords);
    if (query.category) url.searchParams.set("category", query.category);
    url.searchParams.set("limit", "100");
    const payload = (await context.fetchJson(url)) as Record<string, unknown>;
    if (!Array.isArray(payload.jobs)) throw new Error("Remotive response is missing jobs.");
    const jobs = payload.jobs.map(normalize).filter((job): job is NormalizedJob => job !== null);
    return staticPage(jobs, query, cursor);
  }
};

function normalize(value: unknown): NormalizedJob | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const key = normalizedId("remotive", item.id);
  const canonicalUrl = safeHttpsUrl(item.url, ["remotive.com"]);
  const title = cleanText(item.title, 240);
  const company = cleanText(item.company_name, 240);
  if (!key || !canonicalUrl || !title || !company) return null;
  const category = cleanText(item.category, 120);
  const jobType = cleanText(item.job_type, 80);
  return {
    ...key,
    sourceId: "remotive",
    title,
    company,
    canonicalUrl,
    locationText: cleanText(item.candidate_required_location, 160) || "Remote",
    remoteStatus: "remote",
    employmentTypes: jobType ? [jobType] : [],
    categories: category ? [category] : [],
    summary: stripHtml(item.description, 700) || undefined,
    publishedAt: cleanText(item.publication_date, 80) || undefined,
    salaryText: cleanText(item.salary, 120) || undefined,
    attributionLabel: "Remotive",
    attributionUrl: "https://remotive.com"
  };
}
