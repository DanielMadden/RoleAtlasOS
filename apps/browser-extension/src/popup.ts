import { ENABLED_SOURCES, getSource, MANUAL_PLATFORMS, SOURCE_CATALOG } from "./core/catalog";
import { cleanManualSearchPlan, formatSearchPlan } from "./core/manual-search";
import { getManualPlatform } from "./core/manual-platforms";
import type { EnabledSourceId, ManualSearchPlan, NormalizedJob, SearchMessage, SearchResponse, SearchSessionView } from "./core/types";
import "./styles.css";

const sourceSelect = getElement<HTMLSelectElement>("source");
const sourcePolicy = getElement<HTMLSpanElement>("sourcePolicy");
const sourceNote = getElement<HTMLParagraphElement>("sourceNote");
const boardField = getElement<HTMLDivElement>("boardField");
const boardLabel = getElement<HTMLLabelElement>("boardLabel");
const boardKeyInput = getElement<HTMLInputElement>("boardKey");
const jobSearchForm = getElement<HTMLFormElement>("jobSearchForm");
const tagInput = getElement<HTMLInputElement>("tag");
const geoInput = getElement<HTMLInputElement>("geo");
const industryInput = getElement<HTMLInputElement>("industry");
const searchButton = getElement<HTMLButtonElement>("searchJobs");
const loadMoreButton = getElement<HTMLButtonElement>("loadMore");
const jobStatus = getElement<HTMLParagraphElement>("jobStatus");
const jobResults = getElement<HTMLDivElement>("jobResults");
const attribution = getElement<HTMLParagraphElement>("attribution");

const manualPlanForm = getElement<HTMLFormElement>("manualPlanForm");
const planPlatform = getElement<HTMLSelectElement>("planPlatform");
const planNameInput = getElement<HTMLInputElement>("planName");
const planTagsInput = getElement<HTMLInputElement>("planTags");
const planLocationInput = getElement<HTMLInputElement>("planLocation");
const remoteOnlyInput = getElement<HTMLInputElement>("remoteOnly");
const planStatus = getElement<HTMLParagraphElement>("planStatus");
const savedPlans = getElement<HTMLDivElement>("savedPlans");

let activeSession: SearchSessionView | null = null;

function getElement<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing element #${id}`);
  return element as T;
}

function populateSources(): void {
  const enabledGroup = document.createElement("optgroup");
  enabledGroup.label = "Automated sources";
  for (const source of ENABLED_SOURCES) enabledGroup.append(new Option(source.label, source.id));
  const laterGroup = document.createElement("optgroup");
  laterGroup.label = "Requires service or policy approval";
  for (const source of SOURCE_CATALOG.filter((entry) => entry.status !== "enabled")) {
    const option = new Option(`${source.label} — ${source.status === "backend_required" ? "local service" : "policy review"}`, source.id);
    option.disabled = true;
    laterGroup.append(option);
  }
  sourceSelect.append(enabledGroup, laterGroup);
  sourceSelect.value = "jobicy";
}

function populateManualPlatforms(): void {
  for (const platform of MANUAL_PLATFORMS) planPlatform.append(new Option(platform.label, platform.id));
}

function selectedSourceId(): EnabledSourceId {
  return sourceSelect.value as EnabledSourceId;
}

function updateSourceUi(): void {
  const source = getSource(sourceSelect.value);
  if (!source) return;
  boardField.hidden = !source.configLabel;
  boardLabel.textContent = source.configLabel ?? "Employer board";
  boardKeyInput.placeholder = source.configPlaceholder ?? "";
  boardKeyInput.required = Boolean(source.configLabel) && source.id !== "arbeitnow";
  if (source.id === "arbeitnow" && !boardKeyInput.value) boardKeyInput.value = "de";
  sourcePolicy.textContent = source.status === "enabled" ? "Allowed API" : source.status.replace("_", " ");
  sourceNote.textContent = source.statusReason ?? `Policy reviewed ${source.lastReviewedAt}.`;
  attribution.replaceChildren();
  if (source.attributionLabel && source.attributionUrl) {
    attribution.append("Listings provided by ");
    const link = document.createElement("a");
    link.href = source.attributionUrl;
    link.target = "_blank";
    link.rel = "noreferrer";
    link.textContent = source.attributionLabel;
    attribution.append(link, ".");
  }
}

function setBusy(busy: boolean): void {
  searchButton.disabled = busy;
  loadMoreButton.disabled = busy;
  if (busy) jobStatus.textContent = "Searching source…";
}

async function send(message: SearchMessage): Promise<SearchResponse> {
  return chrome.runtime.sendMessage(message) as Promise<SearchResponse>;
}

function formatRemote(status: NormalizedJob["remoteStatus"]): string {
  return status === "remote" ? "Remote" : status === "hybrid" ? "Hybrid" : status === "on_site" ? "On-site" : "Remote unverified";
}

function renderJobs(session: SearchSessionView): void {
  jobResults.replaceChildren();
  for (const job of session.jobs) {
    const card = document.createElement("article");
    card.className = "job-card";
    const title = document.createElement("p");
    title.className = "job-title";
    title.textContent = job.title;
    const meta = document.createElement("p");
    meta.className = "job-meta";
    meta.textContent = [job.company, job.locationText, formatRemote(job.remoteStatus), job.salaryText].filter(Boolean).join(" · ");
    card.append(title, meta);
    if (job.summary) {
      const excerpt = document.createElement("p");
      excerpt.className = "job-excerpt";
      excerpt.textContent = job.summary;
      card.append(excerpt);
    }
    const actions = document.createElement("div");
    actions.className = "card-actions";
    const open = document.createElement("button");
    open.type = "button";
    open.className = "ghost";
    open.textContent = "Open listing";
    open.addEventListener("click", () => void chrome.tabs.create({ url: job.canonicalUrl }));
    actions.append(open);
    card.append(actions);
    jobResults.append(card);
  }
  loadMoreButton.hidden = !session.hasMore;
  jobStatus.textContent = `${session.totalLoaded} unique job${session.totalLoaded === 1 ? "" : "s"} loaded from ${getSource(session.sourceId)?.label ?? session.sourceId}.`;
}

async function applyResponse(response: SearchResponse): Promise<void> {
  if (!response.ok || !response.session) {
    loadMoreButton.hidden = !activeSession?.hasMore;
    const retry = response.error?.retryAfter ? ` Retry after ${response.error.retryAfter}.` : "";
    jobStatus.textContent = `${response.error?.message ?? "Search failed."}${retry}`;
    return;
  }
  activeSession = response.session;
  await chrome.storage.local.set({ activeSearchSessionId: response.session.id });
  renderJobs(response.session);
}

async function startSearch(): Promise<void> {
  const source = getSource(selectedSourceId());
  let origins = [...(source?.requiredOrigins ?? [])];
  if (source?.id === "arbeitnow") {
    origins = [boardKeyInput.value.toLowerCase() === "uk" ? "https://www.arbeitnow.co.uk/api/*" : "https://www.arbeitnow.com/api/*"];
  }
  const permissionRequest = origins.length
    ? chrome.permissions.request({ origins })
    : Promise.resolve(false);
  const priorSessionId = activeSession?.id;
  activeSession = null;
  await chrome.storage.local.remove("activeSearchSessionId");
  if (priorSessionId) void send({ type: "SEARCH_CANCEL", sessionId: priorSessionId });
  setBusy(true);
  jobResults.replaceChildren();
  loadMoreButton.hidden = true;
  try {
    if (!(await permissionRequest)) {
      throw new Error("Permission to contact this job source was not granted.");
    }
    await applyResponse(await send({
      type: "SEARCH_START",
      sourceId: selectedSourceId(),
      query: { keywords: tagInput.value, geo: geoInput.value, category: industryInput.value, pageSize: 20 },
      config: { boardKey: boardKeyInput.value }
    }));
  } catch (error) {
    jobStatus.textContent = error instanceof Error ? error.message : "The extension search service did not respond.";
  } finally {
    setBusy(false);
  }
}

async function loadNextPage(): Promise<void> {
  if (!activeSession) return;
  setBusy(true);
  try {
    await applyResponse(await send({ type: "SEARCH_NEXT", sessionId: activeSession.id }));
  } catch (error) {
    jobStatus.textContent = error instanceof Error ? error.message : "The extension search service did not respond.";
  } finally {
    setBusy(false);
  }
}

async function restoreSearch(): Promise<void> {
  const stored = await chrome.storage.local.get({ activeSearchSessionId: "" });
  if (typeof stored.activeSearchSessionId !== "string" || !stored.activeSearchSessionId) return;
  const response = await send({ type: "SEARCH_GET", sessionId: stored.activeSearchSessionId });
  if (response.ok && response.session) {
    activeSession = response.session;
    sourceSelect.value = response.session.sourceId;
    updateSourceUi();
    renderJobs(response.session);
  } else {
    await chrome.storage.local.remove("activeSearchSessionId");
  }
}

async function loadPlans(): Promise<ManualSearchPlan[]> {
  const stored = await chrome.storage.local.get({ manualSearchPlans: [] });
  if (!Array.isArray(stored.manualSearchPlans)) return [];
  return stored.manualSearchPlans.map((entry: ManualSearchPlan & { platformId?: string }) => ({ ...entry, platformId: entry.platformId ?? "linkedin" }));
}

async function savePlans(plans: ManualSearchPlan[]): Promise<void> {
  await chrome.storage.local.set({ manualSearchPlans: plans.slice(0, 100) });
}

async function copyText(value: string, platformLabel: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(value);
    planStatus.textContent = `Search terms copied. Paste them into ${platformLabel} manually.`;
  } catch {
    planStatus.textContent = "Copy failed. Select the visible plan text instead.";
  }
}

async function renderPlans(): Promise<void> {
  const plans = await loadPlans();
  savedPlans.replaceChildren();
  for (const plan of plans) {
    const platform = getManualPlatform(plan.platformId);
    const card = document.createElement("article");
    card.className = "plan-card";
    const title = document.createElement("p");
    title.className = "job-title";
    title.textContent = `${plan.name} · ${platform?.label ?? plan.platformId}`;
    const copy = document.createElement("p");
    copy.className = "plan-copy";
    copy.textContent = formatSearchPlan(plan);
    const actions = document.createElement("div");
    actions.className = "card-actions";
    const copyButton = document.createElement("button");
    copyButton.type = "button";
    copyButton.className = "ghost";
    copyButton.textContent = "Copy terms";
    copyButton.addEventListener("click", () => void copyText(formatSearchPlan(plan), platform?.label ?? "the platform"));
    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "ghost danger";
    removeButton.textContent = "Remove";
    removeButton.addEventListener("click", async () => {
      await savePlans(plans.filter((entry) => entry.id !== plan.id));
      await renderPlans();
    });
    actions.append(copyButton, removeButton);
    card.append(title, copy, actions);
    savedPlans.append(card);
  }
}

sourceSelect.addEventListener("change", () => {
  boardKeyInput.value = "";
  updateSourceUi();
});
jobSearchForm.addEventListener("submit", (event) => { event.preventDefault(); void startSearch(); });
loadMoreButton.addEventListener("click", () => void loadNextPage());
manualPlanForm.addEventListener("submit", (event) => {
  event.preventDefault();
  void (async () => {
    try {
      const plan = cleanManualSearchPlan({
        platformId: planPlatform.value,
        name: planNameInput.value,
        tags: planTagsInput.value,
        location: planLocationInput.value,
        remoteOnly: remoteOnlyInput.checked
      });
      await savePlans([plan, ...(await loadPlans())]);
      planStatus.textContent = "Manual search plan saved locally.";
      planNameInput.value = "";
      planTagsInput.value = "";
      await renderPlans();
    } catch (error) {
      planStatus.textContent = error instanceof Error ? error.message : "Unable to save plan.";
    }
  })();
});

populateSources();
populateManualPlatforms();
updateSourceUi();
void renderPlans();
void restoreSearch();
