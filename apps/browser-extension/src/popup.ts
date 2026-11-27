import { cleanManualSearchPlan, formatSearchPlan } from "./shared/manual-search";
import { SOURCE_POLICIES } from "./shared/policy";
import type { JobicyJob, ManualSearchPlan, SearchFilters, SearchRequest, SearchResponse } from "./shared/types";
import "./styles.css";

const jobSearchForm = getElement<HTMLFormElement>("jobSearchForm");
const tagInput = getElement<HTMLInputElement>("tag");
const geoInput = getElement<HTMLInputElement>("geo");
const industryInput = getElement<HTMLInputElement>("industry");
const searchButton = getElement<HTMLButtonElement>("searchJobs");
const loadMoreButton = getElement<HTMLButtonElement>("loadMore");
const jobStatus = getElement<HTMLParagraphElement>("jobStatus");
const jobResults = getElement<HTMLDivElement>("jobResults");

const manualPlanForm = getElement<HTMLFormElement>("manualPlanForm");
const planNameInput = getElement<HTMLInputElement>("planName");
const planTagsInput = getElement<HTMLInputElement>("planTags");
const planLocationInput = getElement<HTMLInputElement>("planLocation");
const remoteOnlyInput = getElement<HTMLInputElement>("remoteOnly");
const planStatus = getElement<HTMLParagraphElement>("planStatus");
const savedPlans = getElement<HTMLDivElement>("savedPlans");

let activeFilters: SearchFilters | null = null;
let nextCursor: string | null = null;
let jobs: JobicyJob[] = [];

function getElement<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing element #${id}`);
  return element as T;
}

function setBusy(busy: boolean): void {
  searchButton.disabled = busy;
  loadMoreButton.disabled = busy;
  jobStatus.textContent = busy ? "Searching permitted feed…" : jobStatus.textContent;
}

function currentFilters(): SearchFilters {
  return {
    tag: tagInput.value,
    geo: geoInput.value,
    industry: industryInput.value,
    count: 20
  };
}

async function fetchPage(filters: SearchFilters, cursor?: string): Promise<SearchResponse> {
  const message: SearchRequest = { type: "JOBICY_SEARCH", filters, cursor };
  return chrome.runtime.sendMessage(message) as Promise<SearchResponse>;
}

function formatSalary(job: JobicyJob): string | null {
  if (job.salaryMin === undefined && job.salaryMax === undefined) return null;
  const currency = job.salaryCurrency ?? "";
  const range = [job.salaryMin, job.salaryMax]
    .filter((value): value is number => typeof value === "number")
    .map((value) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(value))
    .join("–");
  return `${currency} ${range}${job.salaryPeriod ? ` / ${job.salaryPeriod}` : ""}`.trim();
}

function renderJobs(): void {
  jobResults.replaceChildren();
  for (const job of jobs) {
    const card = document.createElement("article");
    card.className = "job-card";

    const title = document.createElement("p");
    title.className = "job-title";
    title.textContent = job.jobTitle;

    const meta = document.createElement("p");
    meta.className = "job-meta";
    meta.textContent = [job.companyName, job.jobGeo, formatSalary(job)].filter(Boolean).join(" · ");

    card.append(title, meta);
    if (job.jobExcerpt) {
      const excerpt = document.createElement("p");
      excerpt.className = "job-excerpt";
      excerpt.textContent = job.jobExcerpt;
      card.append(excerpt);
    }

    const actions = document.createElement("div");
    actions.className = "card-actions";
    const open = document.createElement("button");
    open.type = "button";
    open.className = "ghost";
    open.textContent = "Open on Jobicy";
    open.addEventListener("click", () => void chrome.tabs.create({ url: job.url }));
    actions.append(open);
    card.append(actions);
    jobResults.append(card);
  }

  loadMoreButton.hidden = nextCursor === null;
}

async function runSearch(append: boolean): Promise<void> {
  const filters = append && activeFilters ? activeFilters : currentFilters();
  const cursor = append ? nextCursor ?? undefined : undefined;
  if (!filters.tag.trim()) {
    jobStatus.textContent = "Add at least one tag or title.";
    return;
  }

  if (!append) {
    activeFilters = null;
    nextCursor = null;
    jobs = [];
    renderJobs();
  }

  setBusy(true);
  try {
    const response = await fetchPage(filters, cursor);
    if (!response.ok || !response.page) {
      jobStatus.textContent = response.retryAfter
        ? `${response.error ?? "Search failed"} Retry after ${response.retryAfter} seconds.`
        : response.error ?? "Search failed.";
      return;
    }

    activeFilters = filters;
    const seen = new Set(append ? jobs.map((job) => job.id) : []);
    const incoming = response.page.jobs.filter((job) => !seen.has(job.id));
    jobs = append ? [...jobs, ...incoming] : incoming;
    nextCursor = response.page.hasMore ? response.page.nextCursor : null;
    renderJobs();
    jobStatus.textContent = `${jobs.length} unique job${jobs.length === 1 ? "" : "s"} loaded.`;
  } catch {
    jobStatus.textContent = "The extension search service did not respond.";
  } finally {
    setBusy(false);
  }
}

async function loadPlans(): Promise<ManualSearchPlan[]> {
  const stored = await chrome.storage.local.get({ manualSearchPlans: [] });
  return Array.isArray(stored.manualSearchPlans) ? stored.manualSearchPlans : [];
}

async function savePlans(plans: ManualSearchPlan[]): Promise<void> {
  await chrome.storage.local.set({ manualSearchPlans: plans.slice(0, 50) });
}

async function copyText(value: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(value);
    planStatus.textContent = "Search terms copied. Paste them into LinkedIn manually.";
  } catch {
    planStatus.textContent = "Copy failed. Select the visible plan text instead.";
  }
}

async function renderPlans(): Promise<void> {
  const plans = await loadPlans();
  savedPlans.replaceChildren();

  for (const plan of plans) {
    const card = document.createElement("article");
    card.className = "plan-card";
    const title = document.createElement("p");
    title.className = "job-title";
    title.textContent = plan.name;
    const copy = document.createElement("p");
    copy.className = "plan-copy";
    copy.textContent = formatSearchPlan(plan);
    const actions = document.createElement("div");
    actions.className = "card-actions";

    const copyButton = document.createElement("button");
    copyButton.type = "button";
    copyButton.className = "ghost";
    copyButton.textContent = "Copy terms";
    copyButton.addEventListener("click", () => void copyText(formatSearchPlan(plan)));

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

jobSearchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  void runSearch(false);
});

loadMoreButton.addEventListener("click", () => void runSearch(true));

manualPlanForm.addEventListener("submit", (event) => {
  event.preventDefault();
  void (async () => {
    try {
      const plan = cleanManualSearchPlan({
        name: planNameInput.value,
        tags: planTagsInput.value,
        location: planLocationInput.value,
        remoteOnly: remoteOnlyInput.checked
      });
      const plans = await loadPlans();
      await savePlans([plan, ...plans]);
      planStatus.textContent = "Manual search plan saved locally.";
      planNameInput.value = "";
      planTagsInput.value = "";
      await renderPlans();
    } catch (error) {
      planStatus.textContent = error instanceof Error ? error.message : "Unable to save plan.";
    }
  })();
});

jobStatus.textContent = `Ready. ${SOURCE_POLICIES.jobicy.label} policy reviewed ${SOURCE_POLICIES.jobicy.lastReviewedAt}.`;
void renderPlans();
