# Roadmap And Open Decisions

## Definition status

The desired outcome, initial role strategy, source policy, application state
model, privacy boundary, and staged architecture are defined. The decisions at
the end of this document should be confirmed before implementation.

## Phase 0 — Product definition

- [x] Establish fully remote as a hard gate
- [x] Define priority role families and fallback lanes
- [x] Inventory structured, partner, manual, and prohibited sources
- [x] Define truthful resume constraints
- [x] Define approval and confirmation states
- [x] Keep personal data outside the public repository
- [ ] Confirm the remaining candidate preferences

## Phase 1 — Read-only discovery MVP

Proposed first slice:

- TypeScript workspace and local dashboard
- SQLite schema and migrations
- Source-policy registry
- Greenhouse, Lever, and Ashby collectors
- We Work Remotely, Remote OK, and Jobicy collectors
- Raw snapshot preservation, normalization, and deduplication
- Fully-remote and applicant-geography gates
- Review queue with source provenance
- Synthetic fixtures and adapter contract tests

No application automation is included in this phase.

Started early as a reusable foundation:

- [x] Manifest V3 extension shell
- [x] Jobicy tag search and cursor pagination
- [x] Remote OK and Remotive feed adapters with client-side pagination
- [x] Arbeitnow page adapter for the German and UK feeds
- [x] Greenhouse, Lever, and Ashby employer-board adapters
- [x] Unified background search sessions and source-qualified deduplication
- [x] Central fully-remote gate before results enter the extension queue
- [x] Manual search-plan storage across restricted and unsupported platforms
- [x] No LinkedIn, Indeed, Google Jobs, or Glassdoor page access
- [ ] Local service for credentialed, CORS-incompatible, and scheduled sources
- [ ] Curated employer-board registry for Greenhouse, Lever, and Ashby tenants

## Phase 2 — Ranking and feedback

- Candidate preference model
- Verified career fact bank
- Initial weighted ranking model
- Strong, adjacent, stretch, and fallback classifications
- Evidence, gap, and uncertainty explanations
- Dismissal and interest feedback without opaque model self-training
- Scam, staleness, and suspicious-compensation flags

## Phase 3 — Resume studio

- Import and approve a private base resume
- Extract fact records with provenance
- Generate role-specific resume variants
- Requirement-coverage report and factual diff
- Unsupported-claim and metric-scope checks
- PDF and DOCX export
- Artifact versioning and attachment verification

Cover letters and recommendation letters are not part of the initial scope.

## Phase 4 — Application copilot

- Private reusable-answer vault
- New-question review and answer confirmation
- Referrals and networking workspace
- Domain policy enforcement
- Manifest V3 Chrome extension foundation
- Versioned, site-specific application-form adapters
- User-approved form opening and permitted prefilling
- Per-site optional permissions and selector-drift detection
- Final field and attachment preview
- Explicit submit approval
- Confirmation-page or email evidence
- General-purpose AI browser control only as a permitted fallback

## Phase 5 — Broader source coverage

- Adzuna, Jooble, Careerjet, USAJOBS, Himalayas,
  Hacker News Jobs, and ReliefWeb
- Additional ATS providers after per-provider terms review
- User-forwarded alert ingestion for LinkedIn, Indeed, Google, and Glassdoor
- Chrome extension adapters for D1 sources after per-site policy review
- Curated remote SaaS employer registry
- Source health and terms re-review schedules

## Phase 6 — Carefully bounded autonomy

Only after observed reliability and policy review:

- scheduled scans and notifications;
- automatic rejection of clear hard-gate failures;
- automatic draft generation for high-confidence matches;
- prepared application packets awaiting one approval; and
- direct submission connectors only where an official jobseeker API, employer
  agreement, or written permission explicitly allows them.

The system should not become a bulk auto-apply bot. Higher autonomy must reduce
repetitive preparation while preserving truth, consent, platform rules, and the
candidate's reputation.

## Open candidate decisions

Before Phase 2 ranking is considered complete, confirm:

1. Minimum acceptable base pay and treatment of variable compensation
2. Full-time, part-time, contract, and temporary preferences
3. Commission-only tolerance
4. U.S. work authorization and sponsorship requirements
5. Countries and states from which employment is acceptable
6. Time-zone, shift, weekend, and on-call constraints
7. Maximum travel percentage
8. Preferred and excluded industries or company types
9. Target seniority and willingness to take a title step down for a strong role
10. Current-employment wording and availability date
11. Public portfolio and case-study readiness for design roles
12. Whether referral tracking means known contacts, requested introductions,
    professional references, or all three as separate records

## Implementation approval gate

Phase 1 is ready for a technical plan after the user confirms that:

- the product name and public-repository scope are acceptable;
- the target-role ordering is directionally correct;
- fully remote means no hybrid or mandatory in-person training; and
- a local TypeScript and SQLite MVP is the preferred starting point.
