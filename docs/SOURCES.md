# Job Source Inventory

Research snapshot: 2026-11-27. Access rules change, so every adapter must store
the applicable terms URL and a `last_reviewed_at` date.

## Current implementation snapshot

One unified Chrome extension implements read-only discovery for Jobicy, Remote
OK, Remotive, Arbeitnow, and user-configured Greenhouse, Lever, and Ashby
boards. These adapters share normalized records, source-qualified IDs,
background-owned pagination sessions, and a fully-remote hard gate.

Himalayas, Adzuna, Jooble, Careerjet, USAJOBS, and ReliefWeb are registered as
backend-required rather than placing credentials or server responsibilities in
the browser. We Work Remotely is disabled pending clarification of its API/RSS
service terms. All consumer and specialist surfaces without an enabled adapter
are represented as local manual search plans with no host access.

## Access classes

- **A — Official structured discovery:** public or registered API/RSS designed
  to expose jobs.
- **B — Partner or employer credential:** documented API exists, but access or
  application actions require a publisher, employer, or partner credential.
- **C — Employer-careers adapter:** integrate one employer board at a time only
  after reviewing the provider's current terms, robots policy, and limits.
- **D1 — Extension candidate:** no discovery API is available, but a
  user-initiated Chrome adapter may be considered after a current terms and
  policy review.
- **D2 — Link or alert only:** open a saved search, accept a user-supplied link,
  or ingest an email alert; do not automate the consumer interface.
- **E — Automation prohibited by current terms:** ordinary manual use is
  allowed, but no unattended scraping, browser control, or automated
  application is permitted unless written permission is obtained.

## Recommended MVP sources

| Source | Class | Initial use | Official reference |
| --- | --- | --- | --- |
| Greenhouse | A discovery / B submission | Public job-board GET; link to hosted application | [Job Board API](https://docs.greenhouse.io/job-board.html) |
| Lever | A discovery / B submission | Public postings API; use hosted or apply URL | [Postings API](https://github.com/Lever/postings-api) |
| Ashby | A discovery / B submission | Public job-posting feed with remote and compensation fields | [Public API](https://developers.ashbyhq.com/docs/public-job-posting-api) |
| We Work Remotely | A | All-jobs and category RSS with attribution | [RSS feeds](https://weworkremotely.com/remote-job-rss-feed) |
| Remote OK | A | Public JSON with required source attribution and followed links | [API and terms](https://remoteok.com/api) |
| Jobicy | A | Public REST/RSS/MCP; preserve canonical Jobicy URL | [Developer resources](https://github.com/Jobicy/remote-jobs-api) |
| Himalayas | A | Public feed; preserve source and unchanged apply link | [API](https://himalayas.app/api) |
| Arbeitnow | A | Public feed with remote and visa fields; review commercial use | [API](https://www.arbeitnow.com/blog/job-board-api) |
| Remotive | A | Delayed feed with attribution, caching, polling, and redistribution rules | [API terms](https://github.com/remotive-com/remote-jobs-api) |
| Adzuna | A | Registered multi-country search API | [Developer portal](https://developer.adzuna.com/) |
| Jooble | A | Country-specific registered search API | [REST API](https://help.jooble.org/en/support/solutions/articles/60001448238) |
| Careerjet | B | Affiliate search API and link-out; requests include the triggering user's IP address and user agent, requiring privacy review | [Partner API](https://www.careerjet.com/partners/api/) |
| USAJOBS | A | Official API with remote filtering and attribution | [Developer portal](https://developer.usajobs.gov/) |
| Hacker News Jobs | A | Startup job stories through the official Firebase API | [Hacker News API](https://github.com/HackerNews/API) |
| ReliefWeb | A | Humanitarian and nonprofit jobs | [Jobs API](https://apidoc.reliefweb.int/read/resources/jobs/) |

## ATS and employer-career systems

These systems cover a large part of the market. Add documented public adapters
first; treat the remainder as class C until their current terms are reviewed.

| Documented or first-wave | Additional systems to validate |
| --- | --- |
| Greenhouse, Lever, Ashby, SmartRecruiters, Workable, Recruitee | Workday, Personio, Teamtailor, Breezy HR, Pinpoint, Comeet, JazzHR, Jobvite, iCIMS, Oracle Recruiting Cloud, SAP SuccessFactors, ADP Recruiting, UKG, Phenom, BambooHR, Rippling |

SmartRecruiters, Workable, and Recruitee document career-site APIs, but some
modes require employer or partner credentials. Workday career sites expose
structured data to their own frontend, but there is no documented public,
cross-employer search API; any adapter needs a dedicated terms review.

Useful references:

- [SmartRecruiters Posting API](https://developers.smartrecruiters.com/docs/posting-api)
- [Workable careers-page API guidance](https://help.workable.com/hc/en-us/articles/115012771647-Using-the-Workable-API-to-create-a-careers-page)
- [Recruitee API documentation](https://support.recruitee.com/en/articles/1066282-api-documentation)

## Major search and aggregation surfaces

| Surface | Class | Treatment |
| --- | --- | --- |
| LinkedIn Jobs | E | Saved-search link or user-forwarded alert only; no automated site interaction |
| Indeed | E | Saved-search link or user-forwarded alert only without written permission |
| Google Jobs | D2 | Use the original employer/ATS page; Google offers publisher markup, not a seeker search API |
| Glassdoor | D2 | Manual/link-out until a permitted partner path exists |
| ZipRecruiter | D2/B | Consumer search is manual; documented partner APIs are employer/ATS-oriented |
| Monster | D1 | Extension adapter only after current terms review; otherwise email alert or link-out |
| CareerBuilder | D1 | Extension adapter only after current terms review; otherwise email alert or link-out |
| SimplyHired | D1 | Extension adapter only after current terms review; otherwise alert ingestion |
| Talent.com | D1 | Extension adapter only after current terms review; otherwise partnership or link-out |
| Getwork | D1 | Extension adapter only after current terms review; otherwise link-out |
| Jora | D1 | Extension adapter only after current terms review; otherwise link-out |
| Snagajob | D1 | Extension adapter only after current terms review; otherwise link-out |
| Ladders | D1 | Extension adapter only after current terms review; otherwise link-out |
| Robert Half | C/D1 | Prefer direct employer career listings; extension requires policy review |
| Randstad | C/D1 | Prefer direct employer career listings; extension requires policy review |
| Kelly | C/D1 | Prefer direct employer career listings; extension requires policy review |
| Adecco | C/D1 | Prefer direct employer career listings; extension requires policy review |

Current boundaries are explicit: LinkedIn prohibits bots, scraping tools,
browser extensions, and automated activity; Indeed prohibits automated access,
extraction, and application submission without permission. Google Jobs is a
Search presentation built from publisher `JobPosting` data rather than a public
job-seeker API.

Chrome extensions count as automation. Moving a workflow from AI screen control
into an extension does not change the source's rules. LinkedIn and Indeed remain
link-or-alert-only unless written permission is obtained. Class D1 sources may
receive extension adapters only after their current terms and browser-extension
policies are reviewed and recorded in the source registry.

A bounded logged-in DevTools inspection of LinkedIn, Indeed, Google job results,
and Glassdoor is recorded in
[Manual Platform DevTools Research](MANUAL_PLATFORM_RESEARCH.md). It documents
technical page shape without enabling automation or storing page captures.

- [LinkedIn User Agreement](https://www.linkedin.com/legal/user-agreement)
- [LinkedIn prohibited software](https://www.linkedin.com/help/linkedin/answer/a1341387/prohibited-software-and-extensions)
- [Indeed Terms](https://www.indeed.com/legal?hl=en)
- [Google JobPosting documentation](https://developers.google.com/search/docs/appearance/structured-data/job-posting)

## Remote-specific boards

Beyond the structured MVP sources, monitor these through approved feeds,
partnerships, email alerts, or manual link-outs:

- FlexJobs
- Remote.co
- Working Nomads
- JustRemote
- Virtual Vocations
- SkipTheDrive
- Pangian
- Remote4Me
- 4 Day Week
- Jobspresso
- Dynamite Jobs
- NoDesk
- EU Remote Jobs
- Remotely Awesome
- Flexa
- Remote.com Jobs

## Technology and startup sources

- Wellfound
- Built In
- Welcome to the Jungle
- Y Combinator Work at a Startup
- Dice
- Hired
- Tech Jobs for Good
- Climatebase
- Crunchboard
- Authentic Jobs
- Dribbble Jobs
- Behance Jobs
- GitHub company career pages
- Hacker News `Who is hiring?` threads

The employer's canonical career page should be preferred whenever an aggregator
and an ATS carry the same role.

## Sales, success, support, product, and analysis sources

- RepVue jobs
- SalesJobs.com
- Bravado jobs
- Pavilion community jobs
- Support Driven jobs
- Customer Success Jobs
- SuccessCOACHING job board
- Mind the Product jobs
- Product School jobs
- Product Manager HQ jobs
- IIBA Career Center
- PMI Job Board
- Salesforce ecosystem job boards

These are high-value role-specific surfaces, but each needs a live terms and
access review before an automated adapter is implemented.

## Design and development sources

- AIGA Design Jobs
- Coroflot
- UX Jobs Board
- Smashing Magazine Jobs
- Authentic Jobs
- Dribbble Jobs
- Behance Jobs
- JS Remotely
- Python Jobs
- Ruby job boards
- React and framework community job channels

Community channels should be treated as user-directed discovery unless their
operators provide an explicit feed or API.

## Government, nonprofit, education, and international sources

- USAJOBS
- State workforce portals, including IdahoWorks
- GovernmentJobs / NEOGOV
- EURES
- EU Careers
- Canada Job Bank
- UK Civil Service Jobs
- NHS Jobs
- Idealist
- ReliefWeb
- UN Careers
- Devex
- HigherEdJobs
- Chronicle Jobs

Remote labels on public-sector listings still require jurisdiction and duty
station review.

## Direct call-center and customer-service employers

Prefer each employer's canonical career page and ATS:

- Concentrix
- TTEC
- Foundever
- Teleperformance
- Alorica
- Working Solutions
- Liveops
- Arise
- KellyConnect
- Sutherland
- SupportYourApp

Contractor classification, equipment costs, state availability, schedules, and
commission structures require hard-gate checks.

## Freelance and contract marketplaces

This is a separate adapter family because proposals, bids, fees, and marketplace
rules differ from ordinary job applications:

- Upwork
- Freelancer.com
- Fiverr
- Contra
- Toptal
- Braintrust
- A.Team
- Arc
- Lemon.io
- Gun.io
- Guru
- PeoplePerHour
- Catalant
- Topcoder
- 99designs

Use approved OAuth or partner APIs where available. Otherwise provide saved
searches and user-initiated assistance; do not automate bids or proposals.

## Source precedence

When the same job appears in multiple places, prefer:

1. the employer's canonical ATS posting;
2. a structured source with a direct employer apply link;
3. a remote-specific board with clear freshness and attribution;
4. a general aggregator; then
5. a manual consumer-search result.

Never merge listings when employer, title, geography, or requisition identity
is materially uncertain.
