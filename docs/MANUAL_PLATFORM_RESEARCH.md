# Manual Platform DevTools Research

Research date: 2026-12-02

## Scope and method

This was a user-authorized, one-time inspection of logged-in LinkedIn Jobs,
Indeed, Google job results, and Glassdoor through the visible Chrome UI and
Chrome's built-in DevTools. The pass did not inject the RoleAtlasOS extension,
run Console scripts, export a HAR, capture cookies or tokens, replay network
requests, traverse result pages in bulk, submit forms, save jobs, create
alerts, or alter account state. No raw DOM or accessibility dump, screenshot,
or personal page content was retained.

The findings establish technical shape, not permission to automate. Published
terms and source policy remain the controlling boundary.

Policy references reviewed for this pass:

- [LinkedIn automated activity](https://www.linkedin.com/help/linkedin/answer/a1341543)
- [Indeed Terms of Service](https://www.indeed.com/legal?hl=en)
- [Google Terms of Service](https://policies.google.com/terms)
- [Glassdoor Terms of Use](https://www.glassdoor.com/about/terms-2025-11-19/)

## LinkedIn Jobs

Observed characteristics:

- DevTools opens normally on the logged-in Jobs surface.
- The Jobs home exposes a natural-language search field, preferences, a job
  tracker, and multiple recommendation groups.
- Visible job rows carry semantic text for title, company, location,
  workplace type, compensation, benefits, promotion status, and Easy Apply.
- Search-result links contain a job identifier plus long, session-like
  tracking and recommendation parameters. Those full URLs are unsuitable as
  durable identifiers.
- Remote, hybrid, and on-site labels appear independently and must not be
  collapsed into a single remote flag.
- The rendered structure is dynamic; a DevTools tree observed at one moment is
  not a stable selector contract.

Product treatment:

- Keep LinkedIn manual/link-or-alert-only.
- Accept user-forwarded job links or alert messages as inputs.
- Store copyable search plans rather than injecting page controls.
- Use an employer or ATS destination only when the user supplies it or an alert
  explicitly exposes it.

## Indeed

Observed characteristics:

- The logged-in session initially opened a resume-onboarding surface rather
  than the jobs index, showing that account state can redirect the entry flow.
- A direct search URL accepted ordinary query and location parameters and then
  added a selected-job token.
- Indeed presented an updated Terms of Service acceptance gate before exposing
  the search results. The research pass stopped there and did not accept the
  updated terms on the user's behalf.

Product treatment:

- Keep Indeed manual/link-or-alert-only.
- Prefer user-forwarded alerts and canonical employer links.
- Do not depend on a fixed landing page, because account onboarding and terms
  gates can replace the expected search surface.

## Google job results

Observed characteristics:

- An ordinary Google query displayed a Jobs vertical alongside web results.
- The Jobs module exposed Remote, job-type, and date-posted filters plus Job
  postings, Saved jobs, and Following tabs.
- Cards included title, employer, location or Anywhere, source attribution,
  posting age, compensation, work-from-home status, employment type, benefits,
  save, and share controls.
- Results were attributed to underlying boards such as employer sites and
  aggregators, with a link to show more jobs.
- Selecting a card changed an opaque URL fragment. That fragment is presentation
  state, not a suitable canonical job identifier.

Product treatment:

- Treat Google Jobs as a discovery and link-out surface.
- Prefer the underlying employer or ATS URL over Google presentation state.
- Do not build a Google-page collector; ingest the canonical destination or a
  user-forwarded link instead.

## Glassdoor

Observed characteristics:

- The Jobs surface exposed keyword and location fields, For You and Search
  views, a job-alert control, a scrolling job list, and a side-by-side detail
  pane.
- Cards carried company, title, location, compensation, rating, save, and Easy
  Apply signals.
- The detail pane included application controls, resume-fit features,
  qualification prompts, job description, benefits, and compensation details.
- A listing can use language such as `Hybrid remote` even when a card appears
  remote-adjacent. The full workplace evidence must be checked before a role
  passes the remote-only gate.
- DevTools showed a Next.js job-search application alongside multiple
  separately named page modules with hashed assets. Generated class names and
  asset hashes make CSS selectors a poor long-term integration contract.
- The job list used incremental loading rather than a simple visible page
  number on the inspected surface.

Product treatment:

- Keep Glassdoor manual/link-or-alert-only unless written permission or an
  approved partner interface becomes available.
- Use user-selected canonical links and preserve Glassdoor attribution.
- Never infer fully remote from a card label alone.

## Architecture conclusions

1. The pass shows that the rendered pages can be inspected manually; it does
   not make extension automation permissible.
2. Consumer job-search DOMs are dynamic, personalized, and account-state
   dependent. Even with permission, semantic recognition and versioned page
   adapters would be safer than global CSS selectors.
3. The next permitted integration should be alert ingestion: parse
   user-forwarded emails or links, normalize the listing, and resolve the
   employer's canonical posting.
4. When a manual platform redirects to a supported employer ATS, RoleAtlasOS
   can continue through the ATS-specific policy and adapter rather than
   automating the originating consumer site.
5. Remote status and geographic eligibility remain separate hard gates. Labels
   such as `Remote`, `Anywhere`, and `Hybrid remote` require different
   decisions.
6. No inspected page structure should be committed as an enabled automation
   selector until the platform policy permits that operation and a new live
   review confirms the selector.
