import assert from "node:assert/strict";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium } from "playwright";

const userDataDir = await mkdtemp(join(tmpdir(), "role-atlas-extension-"));
const sourceExtensionPath = resolve("dist");
const extensionPath = join(userDataDir, "extension");
await cp(sourceExtensionPath, extensionPath, { recursive: true });
const manifestPath = join(extensionPath, "manifest.json");
const sourceManifest = JSON.parse(await readFile(manifestPath, "utf8"));
assert.deepEqual(sourceManifest.host_permissions ?? [], []);
assert.equal(Array.isArray(sourceManifest.optional_host_permissions), true);

// The test profile pre-grants optional origins so Chromium's browser-level
// permission bubble cannot block Playwright. Product builds keep them optional.
await writeFile(manifestPath, JSON.stringify({
  ...sourceManifest,
  host_permissions: sourceManifest.optional_host_permissions
}, null, 2));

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
      let payload;
      if (url.hostname === "jobicy.com") {
        const cursor = url.searchParams.get("cursor");
        payload = cursor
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
      } else if (url.hostname === "boards-api.greenhouse.io") {
        payload = { jobs: [
          { id: 1, absolute_url: "https://boards.greenhouse.io/acme/jobs/1", title: "Remote Customer Success Manager", location: { name: "Remote, USA" }, content: "<p>Help customers adopt software.</p>" },
          { id: 2, absolute_url: "https://boards.greenhouse.io/acme/jobs/2", title: "Hybrid Customer Success Manager", location: { name: "Denver, CO" }, content: "<p>Three office days.</p>" }
        ] };
      } else {
        throw new Error(`Unexpected test request: ${url}`);
      }
      return new Response(JSON.stringify(payload), { status: 200, headers: { "Content-Type": "application/json" } });
    };
  });

  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/src/popup.html`);
  await assertText(popup, "h1", "Unified remote-role search");
  await assertText(popup, ".policy--manual", "No page access");
  assert.equal(await popup.locator("#source option:not([disabled])").count(), 7);

  await popup.locator("#tag").fill("solutions consultant, sales engineer");
  await popup.locator("#searchJobs").click();
  await popup.waitForFunction(() => document.querySelectorAll(".job-card").length === 2);
  await assertText(popup, "#jobStatus", "2 unique jobs loaded from Jobicy.");
  assert.equal(await popup.locator("#loadMore").isVisible(), true);

  const firstUrl = new URL(await serviceWorker.evaluate(() => globalThis.__lastRoleAtlasUrl));
  assert.equal(firstUrl.searchParams.get("tag"), "solutions consultant, sales engineer");
  assert.equal(firstUrl.searchParams.get("cursor"), null);

  await popup.locator("#loadMore").click();
  await popup.waitForFunction(() => document.querySelectorAll(".job-card").length === 3);
  await assertText(popup, "#jobStatus", "3 unique jobs loaded from Jobicy.");
  const secondUrl = new URL(await serviceWorker.evaluate(() => globalThis.__lastRoleAtlasUrl));
  assert.equal(secondUrl.searchParams.get("cursor"), "cursor-page-2");
  assert.equal(await popup.locator("#loadMore").isVisible(), false);
  const replacedSessionId = await popup.evaluate(async () => (await chrome.storage.local.get("activeSearchSessionId")).activeSearchSessionId);

  await popup.locator("#source").selectOption("greenhouse");
  await popup.locator("#boardKey").fill("acme");
  await popup.locator("#tag").fill("customer success");
  await popup.locator("#searchJobs").click();
  await popup.waitForFunction(() => document.querySelectorAll(".job-card").length === 1);
  await assertText(popup, "#jobStatus", "1 unique job loaded from Greenhouse employer board.");
  await assertText(popup, ".job-card .job-title", "Remote Customer Success Manager");
  const replacedSessionRemoved = await serviceWorker.evaluate(async (sessionId) => {
    const key = `search-session:${sessionId}`;
    for (let attempt = 0; attempt < 20; attempt += 1) {
      if (!(await chrome.storage.session.get(key))[key]) return true;
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    return false;
  }, replacedSessionId);
  assert.equal(replacedSessionRemoved, true);

  await popup.close();
  const reopened = await context.newPage();
  await reopened.goto(`chrome-extension://${extensionId}/src/popup.html`);
  await reopened.waitForFunction(() => document.querySelectorAll(".job-card").length === 1);
  await assertText(reopened, ".job-card .job-title", "Remote Customer Success Manager");
  assert.equal(await reopened.locator("#source").inputValue(), "greenhouse");

  await reopened.locator("#planPlatform").selectOption("indeed");
  await reopened.locator("#planName").fill("SaaS solutions roles");
  await reopened.locator("#planTags").fill("solutions consultant, implementation");
  await reopened.locator("#manualPlanForm button[type='submit']").click();
  await reopened.waitForFunction(() => document.querySelectorAll(".plan-card").length === 1);
  await assertText(reopened, ".plan-card .job-title", "SaaS solutions roles · Indeed");
  await reopened.locator(".plan-card button", { hasText: "Copy terms" }).click();
  await reopened.waitForFunction(() => document.querySelector("#planStatus")?.textContent?.includes("Indeed"));
  await assertText(reopened, "#planStatus", "Search terms copied. Paste them into Indeed manually.");

  assert.deepEqual(sourceManifest.optional_host_permissions.sort(), [
    "https://api.ashbyhq.com/*",
    "https://api.lever.co/*",
    "https://boards-api.greenhouse.io/*",
    "https://jobicy.com/api/*",
    "https://remoteok.com/*",
    "https://remotive.com/api/*",
    "https://www.arbeitnow.co.uk/api/*",
    "https://www.arbeitnow.com/api/*"
  ]);
  const manifest = await serviceWorker.evaluate(() => chrome.runtime.getManifest());
  assert.equal(manifest.content_scripts, undefined);
  assert.equal(sourceManifest.optional_host_permissions.some((origin) => /linkedin|indeed|google|glassdoor/i.test(origin)), false);

  console.log(`runtime ok: extensionId=${extensionId}`);
  console.log("runtime ok: unified source selection, provider pagination, and session restoration");
  console.log("runtime ok: remote-only gate and restricted-site permission boundary");
} finally {
  await context?.close();
  await rm(userDataDir, { recursive: true, force: true });
}

async function assertText(page, selector, expected) {
  await page.waitForSelector(selector);
  const value = (await page.locator(selector).textContent())?.trim();
  assert.equal(value, expected);
}
