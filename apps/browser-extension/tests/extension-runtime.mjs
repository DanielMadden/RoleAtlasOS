import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium } from "playwright";

const extensionPath = resolve("dist");
const userDataDir = await mkdtemp(join(tmpdir(), "role-atlas-extension-"));

let context;
try {
  context = await chromium.launchPersistentContext(userDataDir, {
    headless: false,
    args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`]
  });

  let [serviceWorker] = context.serviceWorkers();
  if (!serviceWorker) serviceWorker = await context.waitForEvent("serviceworker", { timeout: 10_000 });
  const extensionId = new URL(serviceWorker.url()).host;
  assert.ok(extensionId);

  await serviceWorker.evaluate(() => {
    globalThis.fetch = async (input) => {
      const url = new URL(String(input));
      globalThis.__lastRoleAtlasUrl = url.toString();
      const cursor = url.searchParams.get("cursor");
      const payload = cursor
        ? {
            jobs: [
              { id: 2, url: "https://jobicy.com/jobs/2", jobTitle: "Sales Engineer", companyName: "Beta", jobGeo: "USA" },
              { id: 3, url: "https://jobicy.com/jobs/3", jobTitle: "Implementation Consultant", companyName: "Gamma", jobGeo: "USA" }
            ],
            nextCursor: null,
            hasMore: false
          }
        : {
            jobs: [
              { id: 1, url: "https://jobicy.com/jobs/1", jobTitle: "Solutions Consultant", companyName: "Alpha", jobGeo: "USA" },
              { id: 2, url: "https://jobicy.com/jobs/2", jobTitle: "Sales Engineer", companyName: "Beta", jobGeo: "USA" }
            ],
            nextCursor: "cursor-page-2",
            hasMore: true
          };
      return new Response(JSON.stringify(payload), { status: 200, headers: { "Content-Type": "application/json" } });
    };
  });

  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/src/popup.html`);
  await assertText(popup, "h1", "Remote role search");
  await assertText(popup, ".policy--manual", "No page access");

  await popup.locator("#tag").fill("solutions consultant, sales engineer");
  await popup.locator("#searchJobs").click();
  await popup.waitForFunction(() => document.querySelectorAll(".job-card").length === 2);
  await assertText(popup, "#jobStatus", "2 unique jobs loaded.");
  assert.equal(await popup.locator("#loadMore").isVisible(), true);

  const firstUrl = await serviceWorker.evaluate(() => globalThis.__lastRoleAtlasUrl);
  const firstParsed = new URL(firstUrl);
  assert.equal(firstParsed.searchParams.get("tag"), "solutions consultant, sales engineer");
  assert.equal(firstParsed.searchParams.get("cursor"), null);

  await popup.locator("#loadMore").click();
  await popup.waitForFunction(() => document.querySelectorAll(".job-card").length === 3);
  await assertText(popup, "#jobStatus", "3 unique jobs loaded.");
  const secondUrl = await serviceWorker.evaluate(() => globalThis.__lastRoleAtlasUrl);
  assert.equal(new URL(secondUrl).searchParams.get("cursor"), "cursor-page-2");
  assert.equal(await popup.locator("#loadMore").isVisible(), false);

  await popup.locator("#planName").fill("SaaS solutions roles");
  await popup.locator("#planTags").fill("solutions consultant, implementation");
  await popup.locator("#manualPlanForm button[type='submit']").click();
  await popup.waitForFunction(() => document.querySelectorAll(".plan-card").length === 1);
  await assertText(popup, ".plan-card .job-title", "SaaS solutions roles");
  await popup.locator(".plan-card button", { hasText: "Copy terms" }).click();
  await assertText(popup, "#planStatus", "Search terms copied. Paste them into LinkedIn manually.");

  const manifest = await serviceWorker.evaluate(() => chrome.runtime.getManifest());
  assert.deepEqual(manifest.host_permissions, ["https://jobicy.com/api/*"]);
  assert.equal(manifest.content_scripts, undefined);

  console.log(`runtime ok: extensionId=${extensionId}`);
  console.log("runtime ok: Jobicy tag search and cursor pagination");
  console.log("runtime ok: LinkedIn plan has no host permission or content script");
} finally {
  await context?.close();
  await rm(userDataDir, { recursive: true, force: true });
}

async function assertText(page, selector, expected) {
  await page.waitForSelector(selector);
  const value = (await page.locator(selector).textContent())?.trim();
  assert.equal(value, expected);
}
