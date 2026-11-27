# Recorded Product Decisions

## 2026-11-27 — Use one unified extension for every browser capability

### Status

Accepted and implemented for discovery version 0.2.0.

### Decision

RoleAtlasOS will ship one Manifest V3 extension with an internal adapter
registry. It will not create separate extensions for LinkedIn, Indeed, job
boards, or ATS providers. The first executable adapters are Jobicy, Remote OK,
Remotive, Arbeitnow, Greenhouse, Lever, and Ashby.

Sources fall into three visible states inside the same product:

- enabled public discovery adapters;
- backend-required sources that cannot safely run in a browser; and
- manual or policy-review platforms with local search plans and no page access.

The extension requests only the exact public API origins used by the selected
discovery adapter, as optional host permissions from the user's search gesture.
It registers no content scripts. Restricted consumer sites
receive no host permission, and credentials or employer submission secrets are
never embedded in the extension.

Search sessions are background-owned and source-specific. They retain opaque,
page, offset, or client-side pagination state across popup closure. A central
hard gate admits only records whose normalized workplace status is `remote`;
hybrid, on-site, and unknown records do not enter the result queue.

## 2026-11-27 — Prefer Chrome extension adapters for application forms

### Status

Accepted as the implementation direction for sites whose current policies
permit browser automation.

### Decision

RoleAtlasOS will use a Chrome extension with versioned, site-specific adapters
as the primary way to recognize and complete application forms. This replaces
routine general-purpose AI screen control with deterministic field mappings,
explicit page support, narrower permissions, predictable failure behavior, and
better testing.

The extension can receive an approved application packet from the local app,
show the proposed fields and attachment, fill permitted fields, pause for
unknown or sensitive questions, and collect submission evidence. Final
submission remains application-specific and approval-gated.

General-purpose AI browser control remains a fallback for permitted sites that
do not yet have an extension adapter.

### Policy boundary

A Chrome extension is still automation. It does not make a prohibited workflow
permissible. Each source must pass a current policy review before an adapter is
enabled.

- LinkedIn and Indeed remain link-or-alert-only under their current terms.
- Google Jobs remains a discovery link-out to the canonical employer posting.
- Other manual sources are extension candidates only after their terms and
  browser-extension rules are recorded in the source registry.
- Employer and ATS application forms receive their own domain-level policy; a
  provider name alone does not grant permission across every deployment.

### Required extension controls

- Manifest V3 architecture
- Optional, least-privilege host permissions
- User-initiated or explicitly approved runs
- No password, cookie, token, or browser-profile extraction
- No remotely hosted executable code
- Structured and authenticated local-app communication
- Per-field preview and validation
- Resume attachment identity check
- Stops for CAPTCHA, MFA, attestations, new questions, or selector drift
- Separate `submitted` and `confirmed` evidence states
- Redacted diagnostics and synthetic test fixtures

## 2026-11-27 — Do not implement LinkedIn scraping

### Status

Accepted after re-verifying LinkedIn's current published policy.

### Decision

The extension will not request LinkedIn host permissions, inject scripts into
LinkedIn, scrape job cards, paginate LinkedIn results, or automate LinkedIn
actions. LinkedIn's official guidance expressly prohibits browser extensions
that scrape or automate its pages.

The initial extension instead implements tag search and cursor pagination
against Jobicy's explicitly supported public API. It stores LinkedIn search
plans locally so the user can copy the same tags into LinkedIn manually. This
keeps the reusable search and pagination engine moving without risking the
user's LinkedIn account or violating the repository's source policy.
