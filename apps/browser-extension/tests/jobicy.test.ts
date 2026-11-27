import { describe, expect, it } from "vitest";
import { buildJobicyUrl, parseJobicyPage, validateFilters } from "../src/shared/jobicy";
import { cleanManualSearchPlan, formatSearchPlan } from "../src/shared/manual-search";
import { SOURCE_POLICIES } from "../src/shared/policy";
import { parseSearchRequest } from "../src/shared/request";

describe("Jobicy search", () => {
  it("builds a tag search with an opaque cursor", () => {
    const url = buildJobicyUrl(
      { tag: " solutions consultant, sales engineer ", geo: "USA", industry: "", count: 20 },
      "opaque+/cursor=="
    );

    expect(url.origin + url.pathname).toBe("https://jobicy.com/api/jobs");
    expect(url.searchParams.get("tag")).toBe("solutions consultant, sales engineer");
    expect(url.searchParams.get("geo")).toBe("usa");
    expect(url.searchParams.get("count")).toBe("20");
    expect(url.searchParams.get("cursor")).toBe("opaque+/cursor==");
  });

  it("bounds page size and filter lengths", () => {
    const filters = validateFilters({ tag: "x".repeat(200), geo: " USA ", industry: " Tech ", count: 500 });
    expect(filters.tag).toHaveLength(120);
    expect(filters.geo).toBe("usa");
    expect(filters.industry).toBe("tech");
    expect(filters.count).toBe(50);
  });

  it("rejects non-Jobicy result links", () => {
    const page = parseJobicyPage({
      jobs: [
        { id: 1, url: "https://jobicy.com/jobs/example", jobTitle: "Solutions Consultant", companyName: "Example" },
        { id: 2, url: "https://evil.example/jobs/2", jobTitle: "Bad", companyName: "Bad" }
      ],
      nextCursor: "next",
      hasMore: true
    });

    expect(page.jobs).toHaveLength(1);
    expect(page.jobs[0]?.id).toBe(1);
    expect(page.nextCursor).toBe("next");
    expect(page.hasMore).toBe(true);
  });

  it("rejects invalid responses and modified overlong cursors", () => {
    expect(() => parseJobicyPage({ jobs: "not-an-array" })).toThrow("jobs array");
    expect(() =>
      buildJobicyUrl({ tag: "sales", geo: "usa", industry: "", count: 20 }, "x".repeat(8_193))
    ).toThrow("cursor is too long");
  });

  it("validates messages before they reach the background fetcher", () => {
    expect(() => parseSearchRequest({ type: "JOBICY_SEARCH", filters: { tag: 4 } })).toThrow("Invalid search filters");
    expect(() =>
      parseSearchRequest({
        type: "JOBICY_SEARCH",
        filters: { tag: "sales", geo: "usa", industry: "", count: 20 },
        cursor: { token: "bad" }
      })
    ).toThrow("Invalid pagination cursor");
  });
});

describe("manual LinkedIn search plan", () => {
  it("stores only a manual plan and copyable terms", () => {
    const plan = cleanManualSearchPlan(
      { name: " SaaS roles ", tags: " solutions consultant ", location: " United States ", remoteOnly: true },
      "plan-1",
      "2026-11-27T00:00:00.000Z"
    );

    expect(plan.name).toBe("SaaS roles");
    expect(formatSearchPlan(plan)).toBe("solutions consultant | United States | remote");
    expect(SOURCE_POLICIES.linkedin.mode).toBe("link_or_alert_only");
    expect(SOURCE_POLICIES.linkedin.allowedOperations).not.toContain("scrape");
  });
});
