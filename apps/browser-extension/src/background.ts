import { buildJobicyUrl, parseJobicyPage, validateFilters } from "./shared/jobicy";
import { parseSearchRequest } from "./shared/request";
import type { SearchRequest, SearchResponse } from "./shared/types";

async function searchJobicy(request: SearchRequest): Promise<SearchResponse> {
  try {
    const filters = validateFilters(request.filters);
    const cursor = typeof request.cursor === "string" ? request.cursor : undefined;
    const url = buildJobicyUrl(filters, cursor);
    const response = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      credentials: "omit",
      redirect: "error",
      cache: "no-store"
    });

    if (!response.ok) {
      return {
        ok: false,
        error: response.status === 429 ? "Jobicy rate limit reached." : `Jobicy request failed (${response.status}).`,
        retryAfter: response.headers.get("Retry-After") ?? undefined
      };
    }

    const contentType = response.headers.get("Content-Type") ?? "";
    if (!contentType.toLowerCase().includes("application/json")) {
      return { ok: false, error: "Jobicy returned an unexpected content type." };
    }

    return { ok: true, page: parseJobicyPage(await response.json()) };
  } catch {
    return { ok: false, error: "Unable to reach Jobicy." };
  }
}

chrome.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
  let request: SearchRequest;
  try {
    request = parseSearchRequest(message);
  } catch (error) {
    sendResponse({
      ok: false,
      error: error instanceof Error ? error.message : "Invalid extension request."
    } satisfies SearchResponse);
    return false;
  }

  void searchJobicy(request).then(sendResponse);
  return true;
});
