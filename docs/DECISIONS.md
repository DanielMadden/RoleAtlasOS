# Recorded Product Decisions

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
