import type { DiscoveryAdapter, NormalizedJob } from "../core/types";
import { cleanText, matchesQuery, safeHttpsUrl, stripHtml, validateConfig, validateCursor, validateQuery } from "../core/validation";
import { normalizedId, stringArray } from "./shared";

export const arbeitnowAdapter: DiscoveryAdapter = {
  id: "arbeitnow",
  version: 1,
  validateConfig(config) {
    const valid = validateConfig(config, false);
    const market = valid.boardKey.toLowerCase() || "de";
    if (!['de', 'uk'].includes(market)) throw new Error("Arbeitnow market must be de or uk.");
    return { boardKey: market };
  },
  async search(rawQuery, rawConfig, rawCursor, context) {
    const query = validateQuery(rawQuery);
    const config = this.validateConfig(rawConfig);
    const cursor = validateCursor(rawCursor);
    if (cursor && cursor.kind !== "page") throw new Error("Invalid Arbeitnow cursor.");
    const page = cursor?.kind === "page" ? cursor.value : 1;
    const host = config.boardKey === "uk" ? "www.arbeitnow.co.uk" : "www.arbeitnow.com";
    const url = new URL(`https://${host}/api/job-board-api`);
    url.searchParams.set("page", String(page));
    const payload = (await context.fetchJson(url, { maxBytes: 8_000_000 })) as Record<string, unknown>;
    if (!Array.isArray(payload.data)) throw new Error("Arbeitnow response is missing jobs.");
    const jobs = payload.data.map((value) => normalize(value, host)).filter((job): job is NormalizedJob => job !== null)
      .filter((job) => matchesQuery(job, query));
    const links = payload.links && typeof payload.links === "object" ? payload.links as Record<string, unknown> : {};
    return { jobs, next: typeof links.next === "string" ? { kind: "page", value: page + 1 } : { kind: "done" } };
  }
};

function normalize(value: unknown, host: string): NormalizedJob | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const key = normalizedId("arbeitnow", item.slug);
  const canonicalUrl = safeHttpsUrl(item.url, [host.replace(/^www\./, "")]);
  const title = cleanText(item.title, 240);
  const company = cleanText(item.company_name, 240);
  if (!key || !canonicalUrl || !title || !company) return null;
  const created = typeof item.created_at === "number" ? new Date(item.created_at * 1000).toISOString() : undefined;
  return {
    ...key,
    sourceId: "arbeitnow",
    title,
    company,
    canonicalUrl,
    locationText: cleanText(item.location, 160) || undefined,
    remoteStatus: item.remote === true ? "remote" : "unknown",
    employmentTypes: stringArray(item.job_types),
    categories: stringArray(item.tags),
    summary: stripHtml(item.description, 700) || undefined,
    publishedAt: created,
    attributionLabel: "Arbeitnow",
    attributionUrl: host.endsWith("co.uk") ? "https://www.arbeitnow.co.uk" : "https://www.arbeitnow.com"
  };
}
