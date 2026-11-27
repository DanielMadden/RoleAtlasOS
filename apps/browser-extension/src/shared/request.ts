import { MAX_CURSOR_LENGTH } from "./jobicy";
import type { SearchRequest } from "./types";

export function parseSearchRequest(message: unknown): SearchRequest {
  if (!message || typeof message !== "object") throw new Error("Invalid extension request.");
  const candidate = message as Record<string, unknown>;
  if (candidate.type !== "JOBICY_SEARCH") throw new Error("Unsupported extension request.");
  if (!candidate.filters || typeof candidate.filters !== "object") throw new Error("Invalid search filters.");

  const filters = candidate.filters as Record<string, unknown>;
  if (typeof filters.tag !== "string" || typeof filters.geo !== "string" || typeof filters.industry !== "string") {
    throw new Error("Invalid search filters.");
  }
  if (typeof filters.count !== "number" || !Number.isFinite(filters.count)) {
    throw new Error("Invalid page size.");
  }
  if (candidate.cursor !== undefined && typeof candidate.cursor !== "string") {
    throw new Error("Invalid pagination cursor.");
  }
  if (typeof candidate.cursor === "string" && candidate.cursor.length > MAX_CURSOR_LENGTH) {
    throw new Error("Pagination cursor is too long.");
  }

  return {
    type: "JOBICY_SEARCH",
    filters: {
      tag: filters.tag,
      geo: filters.geo,
      industry: filters.industry,
      count: filters.count
    },
    cursor: candidate.cursor as string | undefined
  };
}
