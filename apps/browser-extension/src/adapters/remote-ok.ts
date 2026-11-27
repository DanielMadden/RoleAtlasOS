import type { DiscoveryAdapter, NormalizedJob } from "../core/types";
import { cleanText, safeHttpsUrl, stripHtml, validateConfig, validateQuery } from "../core/validation";
import { normalizedId, remoteFromText, salaryRange, staticPage, stringArray } from "./shared";

export const remoteOkAdapter: DiscoveryAdapter = {
  id: "remote-ok",
  version: 1,
  validateConfig: (config) => validateConfig(config, false),
  async search(rawQuery, config, cursor, context) {
    validateConfig(config, false);
    const query = validateQuery(rawQuery);
    if (context.snapshot) return staticPage(context.snapshot, query, cursor);
    const payload = await context.fetchJson(new URL("https://remoteok.com/api"));
    if (!Array.isArray(payload)) throw new Error("Remote OK response is invalid.");
    const jobs = payload.map(normalize).filter((job): job is NormalizedJob => job !== null);
    return staticPage(jobs, query, cursor);
  }
};

function normalize(value: unknown): NormalizedJob | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const key = normalizedId("remote-ok", item.id);
  const canonicalUrl = safeHttpsUrl(item.url, ["remoteok.com"]);
  const title = cleanText(item.position, 240);
  const company = cleanText(item.company, 240);
  if (!key || !canonicalUrl || !title || !company) return null;
  const tags = stringArray(item.tags);
  return {
    ...key,
    sourceId: "remote-ok",
    title,
    company,
    canonicalUrl,
    applyUrl: safeHttpsUrl(item.apply_url),
    locationText: cleanText(item.location, 160) || "Remote",
    remoteStatus: remoteFromText(item.location, "remote"),
    employmentTypes: [],
    categories: tags,
    summary: stripHtml(item.description, 700) || undefined,
    publishedAt: cleanText(item.date, 80) || undefined,
    salaryText: salaryRange(item.salary_min, item.salary_max),
    attributionLabel: "Remote OK",
    attributionUrl: "https://remoteok.com"
  };
}
