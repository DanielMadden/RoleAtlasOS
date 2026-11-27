# Security, Privacy, And Automation Policy

## Data boundary

This repository is public. It must contain only code, documentation, schemas,
synthetic fixtures, and non-sensitive configuration examples.

Never commit:

- resumes, application answers, referrals, or application history;
- names or contact details from a private career archive;
- passwords, session cookies, API keys, OAuth tokens, or SSH keys;
- browser profiles or raw browser/app state;
- employer application exports or background-check material; or
- unredacted logs, screenshots, recordings, or confirmation emails.

Local runtime data should be encrypted. Secrets belong in the OS keychain or a
managed secret store. Logs must redact personal and authentication data.

## Untrusted content and prompt injection

Job descriptions, company pages, emails, and application forms are untrusted
inputs. Their text must never directly control browser or filesystem tools.

The safety boundary is:

1. fetch content with a restricted client;
2. sanitize and convert it to plain text;
3. use a tool-less model to extract a strict schema;
4. validate fields, URLs, sizes, and enum values outside the model;
5. give downstream models only validated data; and
6. require a structured, policy-checked action plan before browser execution.

Fetchers need SSRF protection, destination allowlists, redirect limits, timeouts,
response-size limits, safe MIME handling, and HTML sanitization.

## Resume integrity

Resume generation is retrieval and transformation, not invention. The system
must block:

- unsupported skills, metrics, credentials, customers, or tools;
- inflated years or responsibility scope;
- altered job titles or employment dates;
- personal ownership of team or downstream results without evidence; and
- keyword stuffing that changes the meaning of experience.

Every generated statement must resolve to approved candidate facts. Ambiguous
claims require review before the artifact can be approved.

## Application controls

- Every adapter has an explicit operation policy.
- Chrome extension permissions are granted per site and only when needed.
- External submission requires a fresh, application-specific approval.
- The user sees the destination, fields, answers, attachments, and material
  attestations before approval.
- CAPTCHAs and MFA require user control and are never bypassed.
- Unknown questions stop the run and can enter the answer vault only after the
  user confirms the response.
- Voluntary demographic, disability, veteran-status, background-check, tax,
  identity, and financial questions are never inferred.
- A submission is confirmed only with provider evidence.

## Platform restrictions

LinkedIn and Indeed are `link_or_alert_only` under their current published
terms.
RoleAtlasOS must not scrape or automate their interfaces without written
permission. Google Jobs is used only as a manual discovery surface; the system
should retrieve the underlying employer or ATS posting instead.

A Chrome extension is not an exception to these rules. Extension adapters are
enabled only where the source policy allows them. Prohibited sites remain
limited to saved links, user-forwarded alerts, and navigation to the canonical
employer application.

Terms and access behavior must be re-reviewed before enabling or materially
changing any adapter.

## Minimum implementation controls

- schema validation for all inputs and model outputs;
- parameterized database queries;
- least-privilege credentials and per-user authorization;
- CSRF protection, secure cookies, restrictive CORS, and security headers for
  any networked UI;
- per-source and per-user rate limiting;
- least-privilege extension host permissions and no remotely hosted code;
- authenticated, schema-validated communication between the local service and
  extension;
- file type, extension, and size validation for uploaded documents;
- malware scanning before distributing uploaded files;
- encrypted storage and TLS for any network transport;
- redacted error handling and audit logging;
- dependency locking, automated security updates, and vulnerability scanning;
- export, correction, retention, and deletion controls; and
- synthetic test data in public fixtures.

## Threats to test

- malicious instructions hidden in job text or HTML;
- poisoned or deceptive application URLs;
- remote-job scams and impersonated employers;
- duplicate or expired jobs presented as new;
- cross-user data access if multi-user support is added;
- accidental reuse of a sensitive answer in the wrong context;
- attaching the wrong resume to an application;
- model-created claims without fact provenance;
- submission without the required approval; and
- a click being recorded as a confirmed application.

## Incident default

When policy, consent, destination, data sensitivity, or application outcome is
unclear, stop the workflow, preserve a redacted diagnostic record, and ask for
review. Do not retry an external action blindly.
