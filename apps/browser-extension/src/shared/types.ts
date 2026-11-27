export interface SearchFilters {
  tag: string;
  geo: string;
  industry: string;
  count: number;
}

export interface JobicyJob {
  id: number;
  url: string;
  jobTitle: string;
  companyName: string;
  jobGeo?: string;
  jobType?: string[];
  jobExcerpt?: string;
  pubDate?: string;
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency?: string;
  salaryPeriod?: string;
}

export interface JobicyPage {
  jobs: JobicyJob[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface SearchRequest {
  type: "JOBICY_SEARCH";
  filters: SearchFilters;
  cursor?: string;
}

export interface SearchResponse {
  ok: boolean;
  page?: JobicyPage;
  error?: string;
  retryAfter?: string;
}

export interface ManualSearchPlan {
  id: string;
  name: string;
  tags: string;
  location: string;
  remoteOnly: boolean;
  createdAt: string;
}
