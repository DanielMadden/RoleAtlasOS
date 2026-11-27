import { getAdapter } from "../adapters/registry";
import { fetchJson } from "./network";
import { reserveSourceRequest } from "./rate-limits";
import type { NormalizedJob, SearchSession, SearchSessionView, SourceConfig, SearchQuery } from "./types";
import { dedupeJobs, validateQuery } from "./validation";

const SESSION_PREFIX = "search-session:";
const MAX_ACCUMULATED_JOBS = 500;
const MAX_SESSION_COUNT = 5;
const MAX_SESSION_AGE_MS = 6 * 60 * 60 * 1_000;

const key = (sessionId: string) => `${SESSION_PREFIX}${sessionId}`;

async function load(sessionId: string): Promise<SearchSession | null> {
  const stored = await chrome.storage.session.get(key(sessionId));
  const session = stored[key(sessionId)];
  return session && typeof session === "object" ? session as SearchSession : null;
}

async function save(session: SearchSession): Promise<void> {
  await chrome.storage.session.set({ [key(session.id)]: session });
}

async function pruneSessions(now = Date.now()): Promise<void> {
  const stored = await chrome.storage.session.get(null);
  const sessions = Object.entries(stored)
    .filter(([storageKey]) => storageKey.startsWith(SESSION_PREFIX))
    .map(([storageKey, value]) => ({ storageKey, session: value as Partial<SearchSession> }))
    .sort((a, b) => Date.parse(b.session.updatedAt ?? "") - Date.parse(a.session.updatedAt ?? ""));
  const expired = sessions
    .filter(({ session }, index) => {
      const updatedAt = Date.parse(session.updatedAt ?? "");
      return index >= MAX_SESSION_COUNT - 1 || !Number.isFinite(updatedAt) || updatedAt < now - MAX_SESSION_AGE_MS;
    })
    .map(({ storageKey }) => storageKey);
  if (expired.length) await chrome.storage.session.remove(expired);
}

function view(session: SearchSession): SearchSessionView {
  return { id: session.id, sourceId: session.sourceId, jobs: session.jobs, hasMore: session.cursor.kind !== "done", totalLoaded: session.jobs.length };
}

function mergeJobs(current: NormalizedJob[], incoming: NormalizedJob[]): NormalizedJob[] {
  return dedupeJobs([...current, ...remoteOnly(incoming)]).slice(0, MAX_ACCUMULATED_JOBS);
}

function remoteOnly(jobs: NormalizedJob[]): NormalizedJob[] {
  return jobs.filter((job) => job.remoteStatus === "remote");
}

export async function startSession(sourceId: SearchSession["sourceId"], rawQuery: SearchQuery, rawConfig: SourceConfig): Promise<SearchSessionView> {
  const adapter = getAdapter(sourceId);
  const query = validateQuery(rawQuery);
  const config = adapter.validateConfig(rawConfig);
  await reserveSourceRequest(sourceId);
  const page = await adapter.search(query, config, undefined, { fetchJson });
  const now = new Date().toISOString();
  const jobs = dedupeJobs(remoteOnly(page.jobs));
  const session: SearchSession = {
    id: crypto.randomUUID(), sourceId, adapterVersion: adapter.version, query, config,
    cursor: page.next, jobs, seenIds: jobs.map((job) => job.id), snapshot: page.snapshot,
    createdAt: now, updatedAt: now
  };
  await pruneSessions();
  await save(session);
  return view(session);
}

export async function nextSession(sessionId: string): Promise<SearchSessionView> {
  const session = await load(sessionId);
  if (!session) throw new Error("Search session was not found.");
  if (session.cursor.kind === "done") return view(session);
  const adapter = getAdapter(session.sourceId);
  if (adapter.version !== session.adapterVersion) throw new Error("Search adapter changed; start a new search.");
  const page = await adapter.search(session.query, session.config, session.cursor, { fetchJson, snapshot: session.snapshot });
  session.jobs = mergeJobs(session.jobs, page.jobs);
  session.seenIds = session.jobs.map((job) => job.id);
  session.cursor = page.next;
  session.snapshot = page.snapshot ?? session.snapshot;
  session.updatedAt = new Date().toISOString();
  await save(session);
  return view(session);
}

export async function getSession(sessionId: string): Promise<SearchSessionView> {
  const session = await load(sessionId);
  if (!session) throw new Error("Search session was not found.");
  return view(session);
}

export async function cancelSession(sessionId: string): Promise<void> {
  await chrome.storage.session.remove(key(sessionId));
}
