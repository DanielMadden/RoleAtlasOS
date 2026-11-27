export interface SourcePolicy {
  id: string;
  label: string;
  mode: "discover_api" | "link_or_alert_only";
  termsUrl: string;
  lastReviewedAt: string;
  allowedOperations: readonly string[];
}

export const SOURCE_POLICIES = {
  jobicy: {
    id: "jobicy",
    label: "Jobicy",
    mode: "discover_api",
    termsUrl: "https://jobicy.com/jobs-rss-feed",
    lastReviewedAt: "2026-11-27",
    allowedOperations: ["tag_search", "cursor_pagination", "open_canonical_listing"]
  },
  linkedin: {
    id: "linkedin",
    label: "LinkedIn",
    mode: "link_or_alert_only",
    termsUrl: "https://www.linkedin.com/help/linkedin/answer/a1341387/prohibited-software-and-extensions",
    lastReviewedAt: "2026-11-27",
    allowedOperations: ["store_manual_search_plan", "copy_search_terms"]
  }
} as const satisfies Record<string, SourcePolicy>;
