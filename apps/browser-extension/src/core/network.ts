import type { FetchJson } from "./types";

export class UpstreamError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly retryAfter?: string
  ) {
    super(message);
  }
}

export const fetchJson: FetchJson = async (url, options) => {
  if (url.protocol !== "https:") throw new UpstreamError("Only HTTPS sources are allowed.");
  const response = await fetch(url, {
    method: "GET",
    headers: { Accept: "application/json" },
    credentials: "omit",
    cache: "no-store",
    referrerPolicy: "no-referrer",
    redirect: "error",
    signal: AbortSignal.timeout(15_000)
  });
  if (!response.ok) {
    throw new UpstreamError(`Source request failed (${response.status}).`, response.status, response.headers.get("Retry-After") ?? undefined);
  }
  const contentType = response.headers.get("Content-Type") ?? "";
  if (!contentType.toLowerCase().includes("json")) throw new UpstreamError("Source returned an unexpected content type.");
  const maxBytes = options?.maxBytes ?? 5_000_000;
  const declaredLength = Number(response.headers.get("Content-Length") ?? 0);
  if (declaredLength > maxBytes) throw new UpstreamError("Source response is too large.");
  const text = await readLimitedText(response, maxBytes);
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new UpstreamError("Source returned invalid JSON.");
  }
};

async function readLimitedText(response: Response, maxBytes: number): Promise<string> {
  if (!response.body) {
    const buffer = await response.arrayBuffer();
    if (buffer.byteLength > maxBytes) throw new UpstreamError("Source response is too large.");
    return new TextDecoder().decode(buffer);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let totalBytes = 0;
  let text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) throw new UpstreamError("Source response is too large.");
      text += decoder.decode(value, { stream: true });
    }
    return text + decoder.decode();
  } finally {
    reader.releaseLock();
  }
}
