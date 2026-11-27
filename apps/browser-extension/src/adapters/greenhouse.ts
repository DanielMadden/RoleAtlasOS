import type { DiscoveryAdapter, NormalizedJob } from "../core/types";
import { cleanText, safeHttpsUrl, stripHtml, validateConfig, validateQuery } from "../core/validation";
import { normalizedId, remoteFromText, staticPage } from "./shared";

export const greenhouseAdapter: DiscoveryAdapter = {
  id: "greenhouse",
  version: 1,
  validateConfig: (config) => validateConfig(config, true),
  async search(rawQuery, rawConfig, cursor, context) {
    const query = validateQuery(rawQuery);
    const config = this.validateConfig(rawConfig);
    if (context.snapshot) return staticPage(context.snapshot, query, cursor);
    const url = new URL(`https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(config.boardKey)}/jobs`);
    url.searchParams.set("content", "true");
    const payload = (await context.fetchJson(url, { maxBytes: 10_000_000 })) as Record<string, unknown>;
    if (!Array.isArray(payload.jobs)) throw new Error("Greenhouse response is missing jobs.");
    const jobs = payload.jobs.map((value) => normalize(value, config.boardKey)).filter((job): job is NormalizedJob => job !== null);
    return staticPage(jobs, query, cursor);
  }
};

function normalize(value: unknown, boardKey: string): NormalizedJob | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const key = normalizedId("greenhouse", item.id);
  const canonicalUrl = safeHttpsUrl(item.absolute_url, ["greenhouse.io"]);
  const title = cleanText(item.title, 240);
  if (!key || !canonicalUrl || !title) return null;
  const location = item.location && typeof item.location === "object" ? cleanText((item.location as Record<string, unknown>).name, 160) : "";
  const departments = Array.isArray(item.departments)
    ? item.departments.map((entry) => entry && typeof entry === "object" ? cleanText((entry as Record<string, unknown>).name, 120) : "").filter(Boolean)
    : [];
  const summary = stripHtml(item.content, 700);
  return {
    ...key,
    sourceId: "greenhouse",
    title,
    company: boardKey,
    canonicalUrl,
    locationText: location || undefined,
    remoteStatus: remoteFromText(location, title),
    employmentTypes: [],
    categories: departments,
    summary: summary || undefined,
    publishedAt: cleanText(item.updated_at, 80) || undefined,
    attributionLabel: "Greenhouse",
    attributionUrl: "https://www.greenhouse.com"
  };
}
