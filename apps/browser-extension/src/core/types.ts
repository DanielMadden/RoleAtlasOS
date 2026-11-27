export type EnabledSourceId =
  | "jobicy"
  | "remote-ok"
  | "remotive"
  | "arbeitnow"
  | "greenhouse"
  | "lever"
  | "ashby";

export type SourceStatus = "enabled" | "backend_required" | "policy_review";
export type RemoteStatus = "remote" | "hybrid" | "on_site" | "unknown";

export interface SourceCatalogEntry {
  id: string;
  label: string;
  status: SourceStatus;
  statusReason?: string;
  configLabel?: string;
  configPlaceholder?: string;
  termsUrl: string;
  lastReviewedAt: string;
  permittedOperations: readonly ("discover_api" | "open_apply_url" | "link_or_alert_only")[];
  rateLimit: string;
  attributionRequired: boolean;
  requiredOrigins?: readonly string[];
  attributionLabel?: string;
  attributionUrl?: string;
}

export interface SearchQuery {
  keywords: string;
  geo: string;
  category: string;
  pageSize: number;
}

export interface SourceConfig {
  boardKey: string;
}

export interface NormalizedJob {
  id: string;
  sourceId: EnabledSourceId;
  externalId: string;
  title: string;
  company: string;
  canonicalUrl: string;
  applyUrl?: string;
  locationText?: string;
  remoteStatus: RemoteStatus;
  employmentTypes: string[];
  categories: string[];
  summary?: string;
  publishedAt?: string;
  salaryText?: string;
  attributionLabel: string;
  attributionUrl: string;
}

export type ProviderCursor =
  | { kind: "opaque"; value: string }
  | { kind: "page"; value: number }
  | { kind: "offset"; value: number }
  | { kind: "client"; value: number }
  | { kind: "done" };

export interface AdapterPage {
  jobs: NormalizedJob[];
  next: ProviderCursor;
  snapshot?: NormalizedJob[];
}

export type FetchJson = (url: URL, options?: { maxBytes?: number }) => Promise<unknown>;

export interface AdapterContext {
  fetchJson: FetchJson;
  snapshot?: NormalizedJob[];
}

export interface DiscoveryAdapter {
  id: EnabledSourceId;
  version: number;
  validateConfig(config: SourceConfig): SourceConfig;
  search(
    query: SearchQuery,
    config: SourceConfig,
    cursor: ProviderCursor | undefined,
    context: AdapterContext
  ): Promise<AdapterPage>;
}

export interface SearchSession {
  id: string;
  sourceId: EnabledSourceId;
  adapterVersion: number;
  query: SearchQuery;
  config: SourceConfig;
  cursor: ProviderCursor;
  jobs: NormalizedJob[];
  seenIds: string[];
  snapshot?: NormalizedJob[];
  createdAt: string;
  updatedAt: string;
}

export interface SearchSessionView {
  id: string;
  sourceId: EnabledSourceId;
  jobs: NormalizedJob[];
  hasMore: boolean;
  totalLoaded: number;
}

export interface SearchError {
  code:
    | "invalid_request"
    | "invalid_config"
    | "session_missing"
    | "source_unavailable"
    | "rate_limited"
    | "upstream_error";
  message: string;
  retryAfter?: string;
}

export interface SearchResponse {
  ok: boolean;
  session?: SearchSessionView;
  error?: SearchError;
}

export type SearchMessage =
  | { type: "SEARCH_START"; sourceId: EnabledSourceId; query: SearchQuery; config: SourceConfig }
  | { type: "SEARCH_NEXT"; sessionId: string }
  | { type: "SEARCH_GET"; sessionId: string }
  | { type: "SEARCH_CANCEL"; sessionId: string };

export interface ManualSearchPlan {
  id: string;
  platformId: string;
  name: string;
  tags: string;
  location: string;
  remoteOnly: boolean;
  createdAt: string;
}
