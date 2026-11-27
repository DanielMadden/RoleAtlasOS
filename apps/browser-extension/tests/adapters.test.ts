import { afterEach, describe, expect, it, vi } from "vitest";
import { REGISTERED_ADAPTERS, getAdapter } from "../src/adapters/registry";
import { normalizedId } from "../src/adapters/shared";
import { ENABLED_SOURCES, SOURCE_CATALOG } from "../src/core/catalog";
import { cleanManualSearchPlan, formatSearchPlan } from "../src/core/manual-search";
import { fetchJson } from "../src/core/network";
import { remotiveRetryAt } from "../src/core/rate-limits";
import type { DiscoveryAdapter, ProviderCursor, SearchQuery, SourceConfig } from "../src/core/types";
import { matchesQuery } from "../src/core/validation";

const query = (overrides: Partial<SearchQuery> = {}): SearchQuery => ({
  keywords: "",
  geo: "",
  category: "",
  pageSize: 20,
  ...overrides
});

const config = (boardKey = ""): SourceConfig => ({ boardKey });

afterEach(() => vi.unstubAllGlobals());

async function search(adapter: DiscoveryAdapter, payload: unknown, options: {
  query?: Partial<SearchQuery>;
  config?: SourceConfig;
  cursor?: ProviderCursor;
} = {}) {
  let requestedUrl = "";
  const page = await adapter.search(
    query(options.query),
    options.config ?? config(),
    options.cursor,
    { fetchJson: async (url) => { requestedUrl = url.toString(); return payload; } }
  );
  return { page, url: new URL(requestedUrl) };
}

describe("unified adapter registry", () => {
  it("keeps every enabled source in the single executable registry", () => {
    expect(REGISTERED_ADAPTERS.map((adapter) => adapter.id).sort()).toEqual(
      ENABLED_SOURCES.map((source) => source.id).sort()
    );
    expect(REGISTERED_ADAPTERS).toHaveLength(7);
    expect(SOURCE_CATALOG.find((source) => source.id === "himalayas")?.status).toBe("backend_required");
    expect(SOURCE_CATALOG.find((source) => source.id === "we-work-remotely")?.status).toBe("policy_review");
  });

  it("uses source-qualified IDs so providers cannot collide", () => {
    expect(normalizedId("jobicy", 42)?.id).toBe("jobicy:42");
    expect(normalizedId("remotive", 42)?.id).toBe("remotive:42");
  });
});

describe("provider adapters", () => {
  it("preserves Jobicy's opaque cursor and rejects foreign links", async () => {
    const { page, url } = await search(getAdapter("jobicy"), {
      jobs: [
        { id: 1, url: "https://jobicy.com/jobs/1", jobTitle: "Solutions Consultant", companyName: "Alpha", jobGeo: "USA" },
        { id: 2, url: "https://evil.example/2", jobTitle: "Bad", companyName: "Bad" }
      ],
      nextCursor: "opaque+/cursor==",
      hasMore: true
    }, { query: { keywords: "solutions consultant", geo: "USA" } });
    expect(url.searchParams.get("tag")).toBe("solutions consultant");
    expect(page.jobs.map((job) => job.id)).toEqual(["jobicy:1"]);
    expect(page.next).toEqual({ kind: "opaque", value: "opaque+/cursor==" });
  });

  it("drops Remote OK's legal notice and paginates a cached snapshot", async () => {
    const adapter = getAdapter("remote-ok");
    const { page } = await search(adapter, [
      { legal: "Please attribute Remote OK" },
      { id: 1, url: "https://remoteok.com/remote-jobs/1", position: "Sales Engineer", company: "Alpha", tags: ["sales"] },
      { id: 2, url: "https://remoteok.com/remote-jobs/2", position: "Support Engineer", company: "Beta", tags: ["support"] }
    ], { query: { pageSize: 1 } });
    expect(page.jobs).toHaveLength(1);
    expect(page.snapshot).toHaveLength(2);
    expect(page.next).toEqual({ kind: "client", value: 1 });
    const second = await adapter.search(query({ pageSize: 1 }), config(), page.next, {
      fetchJson: async () => { throw new Error("cached pagination should not fetch"); },
      snapshot: page.snapshot
    });
    expect(second.jobs[0]?.id).toBe("remote-ok:2");
  });

  it("uses Remotive's documented search and category parameters", async () => {
    const { page, url } = await search(getAdapter("remotive"), {
      jobs: [{ id: 7, url: "https://remotive.com/remote-jobs/sales/7", title: "Account Executive", company_name: "Acme", candidate_required_location: "USA", category: "Sales" }]
    }, { query: { keywords: "account executive", category: "Sales" } });
    expect(url.searchParams.get("search")).toBe("account executive");
    expect(url.searchParams.get("category")).toBe("Sales");
    expect(page.jobs[0]?.remoteStatus).toBe("remote");
  });

  it("follows Arbeitnow page links and validates the selected market", async () => {
    const { page, url } = await search(getAdapter("arbeitnow"), {
      data: [{ slug: "remote-support", url: "https://www.arbeitnow.co.uk/jobs/remote-support", title: "Support Specialist", company_name: "Example", location: "UK", remote: true, tags: ["support"] }],
      links: { next: "https://www.arbeitnow.co.uk/api/job-board-api?page=2" }
    }, { config: config("uk") });
    expect(url.hostname).toBe("www.arbeitnow.co.uk");
    expect(page.next).toEqual({ kind: "page", value: 2 });
    expect(() => getAdapter("arbeitnow").validateConfig(config("us"))).toThrow("de or uk");
  });

  it("filters and client-paginates a Greenhouse employer board", async () => {
    const { page, url } = await search(getAdapter("greenhouse"), {
      jobs: [
        { id: 1, absolute_url: "https://boards.greenhouse.io/acme/jobs/1", title: "Remote Solutions Consultant", location: { name: "Remote, USA" }, content: "<p>Customer-facing role</p>" },
        { id: 2, absolute_url: "https://boards.greenhouse.io/acme/jobs/2", title: "Office Manager", location: { name: "New York" } }
      ]
    }, { config: config("acme"), query: { keywords: "solutions" } });
    expect(url.pathname).toContain("/boards/acme/jobs");
    expect(page.jobs.map((job) => job.id)).toEqual(["greenhouse:1"]);
    expect(page.jobs[0]?.summary).toBe("Customer-facing role");
  });

  it("uses Lever offsets and preserves reliable workplace types", async () => {
    const payload = Array.from({ length: 100 }, (_, index) => ({
      id: String(index),
      hostedUrl: `https://jobs.lever.co/acme/${index}`,
      applyUrl: `https://jobs.lever.co/acme/${index}/apply`,
      text: index === 0 ? "Sales Engineer" : `Role ${index}`,
      workplaceType: index === 0 ? "remote" : "hybrid",
      categories: { location: "USA", team: "Sales" }
    }));
    const { page, url } = await search(getAdapter("lever"), payload, {
      config: config("acme"),
      query: { keywords: "sales engineer" }
    });
    expect(url.searchParams.get("skip")).toBe("0");
    expect(url.searchParams.get("limit")).toBe("20");
    expect(page.jobs[0]?.remoteStatus).toBe("remote");
    expect(page.next).toEqual({ kind: "offset", value: 100 });
  });

  it("does not discard matches beyond the requested UI page size", async () => {
    const leverPayload = Array.from({ length: 25 }, (_, index) => ({
      id: String(index),
      hostedUrl: `https://jobs.lever.co/acme/${index}`,
      text: `Remote Role ${index}`,
      workplaceType: "remote",
      categories: { location: "USA" }
    }));
    const lever = await search(getAdapter("lever"), leverPayload, { config: config("acme"), query: { pageSize: 20 } });
    expect(lever.page.jobs).toHaveLength(25);

    const arbeitnowPayload = Array.from({ length: 25 }, (_, index) => ({
      slug: `role-${index}`,
      url: `https://www.arbeitnow.com/jobs/role-${index}`,
      title: `Remote Role ${index}`,
      company_name: "Example",
      location: "USA",
      remote: true
    }));
    const arbeitnow = await search(getAdapter("arbeitnow"), { data: arbeitnowPayload, links: { next: null } }, { query: { pageSize: 20 } });
    expect(arbeitnow.page.jobs).toHaveLength(25);
  });

  it("excludes unlisted Ashby jobs and distinguishes hybrid from remote", async () => {
    const { page } = await search(getAdapter("ashby"), { jobs: [
      { jobUrl: "https://jobs.ashbyhq.com/acme/remote", applyUrl: "https://jobs.ashbyhq.com/acme/remote/application", title: "Remote CSM", workplaceType: "Remote", location: "USA", isListed: true },
      { jobUrl: "https://jobs.ashbyhq.com/acme/hybrid", title: "Hybrid CSM", workplaceType: "Hybrid", location: "Denver", isListed: true },
      { jobUrl: "https://jobs.ashbyhq.com/acme/hidden", title: "Hidden", workplaceType: "Remote", isListed: false }
    ] }, { config: config("acme") });
    expect(page.jobs.map((job) => job.remoteStatus)).toEqual(["remote", "hybrid"]);
  });
});

describe("manual plans", () => {
  it("stores any catalogued manual platform without granting page access", () => {
    const plan = cleanManualSearchPlan(
      { platformId: "indeed", name: "SaaS roles", tags: "solutions consultant", location: "United States", remoteOnly: true },
      "plan-1",
      "2026-11-27T00:00:00.000Z"
    );
    expect(formatSearchPlan(plan)).toBe("solutions consultant | United States | remote");
    expect(plan.platformId).toBe("indeed");
  });
});

describe("eligibility filtering", () => {
  it("does not treat remote status as proof of geographic eligibility", () => {
    const base = {
      id: "remotive:1",
      sourceId: "remotive" as const,
      externalId: "1",
      title: "Remote role",
      company: "Example",
      canonicalUrl: "https://remotive.com/remote-jobs/1",
      remoteStatus: "remote" as const,
      employmentTypes: [],
      categories: [],
      attributionLabel: "Remotive",
      attributionUrl: "https://remotive.com"
    };
    const usaQuery = query({ geo: "USA" });
    expect(matchesQuery({ ...base, locationText: "France only" }, usaQuery)).toBe(false);
    expect(matchesQuery({ ...base, locationText: "Worldwide" }, usaQuery)).toBe(true);
    expect(matchesQuery({ ...base, locationText: "United States" }, usaQuery)).toBe(true);
  });
});

describe("restricted network client", () => {
  it("omits credentials and rejects redirects", async () => {
    const request = vi.fn(async (_input: URL, init?: RequestInit) => {
      expect(init?.credentials).toBe("omit");
      expect(init?.redirect).toBe("error");
      return new Response('{"ok":true}', { headers: { "Content-Type": "application/json" } });
    });
    vi.stubGlobal("fetch", request);
    await expect(fetchJson(new URL("https://jobicy.com/api/jobs"))).resolves.toEqual({ ok: true });
  });

  it("rejects an oversized declared response before parsing", async () => {
    vi.stubGlobal("fetch", async () => new Response("{}", {
      headers: { "Content-Type": "application/json", "Content-Length": "999" }
    }));
    await expect(fetchJson(new URL("https://jobicy.com/api/jobs"), { maxBytes: 10 })).rejects.toThrow("too large");
  });
});

describe("provider rate policy", () => {
  it("enforces Remotive's two-per-minute and four-per-day ceilings", () => {
    const now = Date.parse("2026-11-27T12:00:00.000Z");
    expect(remotiveRetryAt([now - 10_000], now)).toBeUndefined();
    expect(remotiveRetryAt([now - 50_000, now - 10_000], now)).toBe(now + 10_000);
    expect(remotiveRetryAt([now - 3_600_000, now - 2_000_000, now - 1_000_000, now - 10_000], now)).toBe(now - 3_600_000 + 86_400_000);
  });
});
