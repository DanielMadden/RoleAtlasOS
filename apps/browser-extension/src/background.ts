import { cancelSession, getSession, nextSession, startSession } from "./core/search-sessions";
import { UpstreamError } from "./core/network";
import type { EnabledSourceId, SearchMessage, SearchResponse, SourceConfig, SearchQuery } from "./core/types";

const ENABLED_SOURCE_IDS = new Set<EnabledSourceId>(["jobicy", "remote-ok", "remotive", "arbeitnow", "greenhouse", "lever", "ashby"]);

function parseMessage(value: unknown): SearchMessage {
  if (!value || typeof value !== "object") throw new Error("Invalid extension request.");
  const message = value as Record<string, unknown>;
  if (message.type === "SEARCH_START") {
    if (typeof message.sourceId !== "string" || !ENABLED_SOURCE_IDS.has(message.sourceId as EnabledSourceId)) throw new Error("Invalid source.");
    if (!message.query || typeof message.query !== "object" || !message.config || typeof message.config !== "object") throw new Error("Invalid search request.");
    return { type: "SEARCH_START", sourceId: message.sourceId as EnabledSourceId, query: message.query as SearchQuery, config: message.config as SourceConfig };
  }
  if (["SEARCH_NEXT", "SEARCH_GET", "SEARCH_CANCEL"].includes(String(message.type))) {
    if (typeof message.sessionId !== "string" || !/^[0-9a-f-]{36}$/i.test(message.sessionId)) throw new Error("Invalid search session.");
    return { type: message.type as "SEARCH_NEXT" | "SEARCH_GET" | "SEARCH_CANCEL", sessionId: message.sessionId };
  }
  throw new Error("Unsupported extension request.");
}

async function handle(rawMessage: unknown): Promise<SearchResponse> {
  try {
    const message = parseMessage(rawMessage);
    if (message.type === "SEARCH_START") return { ok: true, session: await startSession(message.sourceId, message.query, message.config) };
    if (message.type === "SEARCH_NEXT") return { ok: true, session: await nextSession(message.sessionId) };
    if (message.type === "SEARCH_GET") return { ok: true, session: await getSession(message.sessionId) };
    await cancelSession(message.sessionId);
    return { ok: true };
  } catch (error) {
    const isRateLimit = error instanceof UpstreamError && error.status === 429;
    const message = error instanceof Error ? error.message : "Search failed.";
    return {
      ok: false,
      error: {
        code: isRateLimit ? "rate_limited" : message.includes("session") ? "session_missing" : "upstream_error",
        message,
        retryAfter: error instanceof UpstreamError ? error.retryAfter : undefined
      }
    };
  }
}

chrome.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
  void handle(message).then(sendResponse);
  return true;
});
