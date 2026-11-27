import type { DiscoveryAdapter, NormalizedJob } from "../core/types";
import { cleanText, matchesQuery, safeHttpsUrl, validateConfig, validateCursor, validateQuery } from "../core/validation";
import { normalizedId, salaryRange } from "./shared";

export const leverAdapter: DiscoveryAdapter = {
  id: "lever",
  version: 1,
  validateConfig: (config) => validateConfig(config, true),
  async search(rawQuery, rawConfig, rawCursor, context) {
    const query = validateQuery(rawQuery);
    const config = this.validateConfig(rawConfig);
    const cursor = validateCursor(rawCursor);
    if (cursor && cursor.kind !== "offset") throw new Error("Invalid Lever cursor.");
    const skip = cursor?.kind === "offset" ? cursor.value : 0;
    const limit = query.pageSize;
    const url = new URL(`https://api.lever.co/v0/postings/${encodeURIComponent(config.boardKey)}`);
    url.searchParams.set("mode", "json");
    url.searchParams.set("skip", String(skip));
    url.searchParams.set("limit", String(limit));
    const payload = await context.fetchJson(url, { maxBytes: 8_000_000 });
    if (!Array.isArray(payload)) throw new Error("Lever response is invalid.");
    const all = payload.map((value) => normalize(value, config.boardKey)).filter((job): job is NormalizedJob => job !== null);
    const jobs = all.filter((job) => matchesQuery(job, query));
    return { jobs, next: payload.length < limit ? { kind: "done" } : { kind: "offset", value: skip + payload.length } };
  }
};

function normalize(value: unknown, boardKey: string): NormalizedJob | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const key = normalizedId("lever", item.id);
  const canonicalUrl = safeHttpsUrl(item.hostedUrl, ["lever.co"]);
  const title = cleanText(item.text, 240);
  if (!key || !canonicalUrl || !title) return null;
  const categories = item.categories && typeof item.categories === "object" ? item.categories as Record<string, unknown> : {};
  const workplace = cleanText(item.workplaceType, 40).toLowerCase();
  const salary = item.salaryRange && typeof item.salaryRange === "object" ? item.salaryRange as Record<string, unknown> : {};
  const commitment = cleanText(categories.commitment, 80);
  const salaryText = salaryRange(salary.min, salary.max, salary.currency, salary.interval) || cleanText(item.salaryDescriptionPlain, 120) || undefined;
  return {
    ...key,
    sourceId: "lever",
    title,
    company: boardKey,
    canonicalUrl,
    applyUrl: safeHttpsUrl(item.applyUrl, ["lever.co"]),
    locationText: cleanText(categories.location, 160) || undefined,
    remoteStatus: workplace === "remote" ? "remote" : workplace === "hybrid" ? "hybrid" : workplace === "on-site" ? "on_site" : "unknown",
    employmentTypes: commitment ? [commitment] : [],
    categories: [cleanText(categories.team, 120), cleanText(categories.department, 120)].filter(Boolean),
    summary: cleanText(item.descriptionPlain, 700) || undefined,
    salaryText,
    attributionLabel: "Lever",
    attributionUrl: "https://www.lever.co"
  };
}
