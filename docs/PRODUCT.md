# Product Definition

## Desired outcome

RoleAtlasOS should make the job search feel like a small, trustworthy work queue
rather than a second full-time job. It should find relevant remote roles early,
remove duplicates and ineligible jobs, show why each opportunity is or is not a
fit, prepare an accurate resume, and carry an approved application as far as the
destination permits.

## Users and scope

The first user is a United States-based, cross-functional product and
operations professional seeking fully remote work, preferably in technology.
The product should eventually support other candidate profiles, but the first
ranking model should be useful for this real search rather than prematurely
generic.

### In scope

- Scheduled discovery from approved APIs, feeds, employer job boards, and
  user-provided links or alerts
- Remote and geographic-eligibility validation
- Normalization, expiry checks, fraud flags, and cross-source deduplication
- Explainable role ranking and a review queue
- A verified career fact bank with provenance
- Per-job resume generation and a visible change report
- A reusable application-answer bank with sensitivity and expiry controls
- A private referrals and networking workspace
- Chrome-extension application assistance on permitted domains
- Explicit application states, receipts, and follow-up tracking

### Not in the first release

- Unattended scraping or automation on LinkedIn, Indeed, or other prohibited
  surfaces
- Bulk auto-apply behavior
- Invented or embellished resume content
- Generated recommendation letters or fabricated references
- CAPTCHA, MFA, rate-limit, or access-control bypasses
- Storage of passwords, Social Security numbers, background-check documents,
  banking details, or voluntary demographic answers
- Publishing personal resumes, answers, referrals, or application history in
  this repository

## Primary workflow

1. Collect new listings from allowed sources.
2. Normalize each listing while preserving its original text and URL.
3. Reject listings that fail the remote, geography, freshness, or user-policy
   gates.
4. Deduplicate the same job across boards and prefer the employer's own posting.
5. Rank the survivors and explain the evidence, gaps, and uncertainty.
6. Let the user dismiss, watch, shortlist, or approve a role.
7. Build a resume only from approved candidate facts.
8. Show the tailored resume, requirement coverage, and factual diff.
9. After approval, open the official application and let a site-specific Chrome
   extension adapter prepare allowed fields.
10. Pause for any unknown, sensitive, or per-application question.
11. Submit only after explicit approval and only where the operation is allowed.
12. Record confirmation evidence and schedule appropriate follow-up.

The extension is the primary form-completion mechanism. General-purpose AI
screen control is reserved for permitted sites that do not yet have a stable
extension adapter, and it follows the same preview and approval rules.

## Application states

```text
discovered
  -> rejected | watching | shortlisted
  -> approved_for_tailoring
  -> resume_drafted
  -> resume_approved
  -> form_started
  -> blocked_for_answer | ready_to_submit
  -> submitted
  -> confirmed
  -> follow_up_due | closed
```

`submitted` and `confirmed` are intentionally separate. A form interaction can
fail after the submit action, and only provider evidence can establish the
confirmed state.

## Reusable application answers

Every saved answer needs:

- a normalized question fingerprint;
- the exact user-confirmed answer;
- source and last-confirmed date;
- sensitivity classification;
- expiration or re-confirmation policy;
- eligible domains or contexts; and
- a `confirm_every_time` option.

The system may suggest a saved answer but must ask when the question is new,
materially different, stale, sensitive, or dependent on the specific role.

## Referrals workspace

Referrals are treated as a relationship workflow rather than a document to
mass-send. A private record can connect a company, role, known contact, outreach
status, next action, and approved talking points. It must not expose private
third-party information in public code, logs, or generated artifacts.

## Success measures

- Percentage of surfaced jobs that are genuinely fully remote and eligible
- Duplicate and expired-listing suppression rate
- Shortlist rate among reviewed jobs
- Time from posting to discovery
- Resume statements with complete fact provenance
- Application completion and confirmation rate
- Interview conversion by source and role family
- User corrections required per generated resume or application
- Number of external actions taken without the required approval: always zero
