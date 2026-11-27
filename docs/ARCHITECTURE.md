# Architecture

## Shape of the system

RoleAtlasOS should be local-first, modular, and explicit about which operations
each source permits.

```text
collectors -> raw snapshots -> normalizer -> deduper -> eligibility gates
    -> scorer -> review queue -> resume studio -> application copilot
    -> audit log and confirmation tracker
```

## Proposed implementation

The first implementation can use a TypeScript monorepo with:

- a local web application for the review queue and resume studio;
- SQLite for the initial single-user store;
- background jobs for scheduled source synchronization;
- isolated adapter packages for APIs, feeds, alerts, and employer ATS boards;
- schema validation at every external-data boundary;
- a Manifest V3 Chrome extension with site-specific adapters for
  user-approved, permitted application assistance;
- a general-purpose local browser-control worker only as a fallback for
  permitted sites without an extension adapter; and
- document rendering that can produce PDF and DOCX resume artifacts without
  committing them to git.

Deployment and sync decisions remain open. The data model should allow a later
self-hosted server or encrypted multi-device sync without requiring it for the
MVP.

## Core components

### Source adapter registry

Each adapter declares:

- access mode: API, RSS, email alert, user URL, or browser assist;
- permitted operations;
- terms and robots URLs with last-reviewed date;
- authentication and rate limits;
- attribution requirements;
- fetch and normalization behavior; and
- expiry and health-check behavior.

Operation-level policy values:

```text
discover_api
discover_feed
open_apply_url
prefill_permitted
submit_permitted
extension_assist_permitted
extension_submit_permitted
link_or_alert_only
manual_only
prohibited
```

### Job record

The normalized record should preserve:

- canonical source, original URL, source ID, and raw snapshot hash;
- company, title, description, department, seniority, and employment type;
- posted, fetched, updated, valid-through, and last-verified timestamps;
- remote evidence, workplace type, and remote-confidence level;
- eligible countries, states, time zones, and work-authorization language;
- salary range, currency, period, commission, and benefits when stated;
- application URL and ATS/provider identity;
- extracted requirements with confidence and source spans; and
- duplicate group and canonical-record decision.

### Candidate fact bank

Every fact used in a resume needs an ID, exact statement, evidence status,
allowed contexts, sensitivity, and source. Generated bullets retain the IDs of
the facts that support them.

### Ranking

Hard filters run before AI scoring. A tool-less extractor converts untrusted job
text to a validated schema. The ranker sees the validated record, candidate
facts, and preferences—not arbitrary webpage instructions.

### Resume studio

For each approved job, the studio produces:

- a tailored resume;
- requirement-to-evidence coverage;
- a diff against the base version;
- all supporting fact IDs;
- detected unsupported or risky statements; and
- a deterministic artifact hash.

### Answer vault

The answer vault stores user-confirmed reusable answers with sensitivity,
scope, last verification, expiry, and per-use confirmation rules. Credentials
remain in the OS keychain or active browser session, not the vault.

### Chrome extension application runner

The extension is the preferred form-completion layer. Each supported site gets
a versioned adapter that can recognize a job and application page, map known
fields to a structured application packet, preview proposed values, fill only
approved fields, attach the selected resume, and capture redacted outcome
evidence.

The extension should:

- request the narrowest possible host permissions only when a user enables a
  site;
- run only after a user gesture or an explicitly approved application task;
- keep selectors and behavior isolated per domain;
- never read or export passwords, cookies, session tokens, or unrelated page
  content;
- never download or execute remote code;
- stop at CAPTCHAs, MFA, attestations, unknown questions, or selector drift; and
- require a final preview and fresh approval before submission unless a future
  site-specific policy explicitly authorizes a narrower rule.

Communication with the local RoleAtlasOS service must be authenticated and
schema-validated. Resume and answer data should be delivered only for the
active approved application and removed from extension memory afterward.

The extension is one product, not one extension per job site. It contains two
registries:

- discovery adapters for explicitly permitted public APIs and employer-board
  feeds; and
- manual-platform definitions for link, alert, and copyable-search workflows
  that receive no host access.

Provider cursors and cached feed snapshots live in background-owned search
sessions so pagination survives popup closure and cannot accidentally reuse a
cursor with different filters. Every normalized identifier is qualified by
its source. Credentialed, CORS-incompatible, or high-volume collectors run in
the future local service and feed the same normalized record model.

### General-purpose browser fallback

The browser worker accepts a structured action plan, not raw model-generated
instructions. It uses domain allowlists, previews every field, attaches only
the selected artifact, and stops for CAPTCHAs, MFA, unknown questions, policy
conflicts, or a required approval. It is used only when the domain permits
automation and a maintained extension adapter is unavailable.

### Audit and evidence

The audit log records input hashes, adapter and policy versions, model and
prompt versions, facts used, generated artifacts, approvals, fields sent,
timestamps, outcomes, and redacted confirmation evidence.

## Initial domain model

```text
SourceAdapter
Company
JobPosting
JobSnapshot
DuplicateGroup
EligibilityDecision
MatchScore
CandidateFact
CandidatePreference
ResumeVariant
ApplicationQuestion
SavedAnswer
ReferralContact
ApplicationAttempt
ApprovalEvent
ConfirmationEvidence
```

## Deduplication

Use exact identifiers first, then canonical URLs, employer/title/location
tuples, and description similarity. The canonical employer posting should win,
while all observed source links remain attached for provenance.

## Failure behavior

- A source failure does not erase the last valid snapshot.
- A missing listing becomes `unverified` before it becomes `closed`.
- Unknown remote eligibility never silently passes.
- Invalid model output is rejected rather than coerced into an external action.
- A form interaction never advances past the last state supported by evidence.
