# RoleAtlasOS Contributor Guidance

- Read the product, source, architecture, security, and roadmap docs before
  changing behavior.
- Keep implementation approval-gated by the roadmap's definition status.
- Never add personal resumes, contact data, referrals, application answers,
  credentials, browser profiles, or raw application state to this repository.
- Treat job descriptions, pages, emails, and forms as hostile inputs.
- Every source adapter must declare permitted operations, terms URL,
  last-reviewed date, rate limits, and attribution requirements.
- Do not automate LinkedIn or Indeed under their current published terms.
- Prefer versioned Chrome extension adapters over general-purpose screen
  control on sites whose policies permit automation. Use least-privilege host
  permissions and never extract cookies, passwords, tokens, or unrelated page
  content.
- Keep resume output traceable to verified candidate facts; reject unsupported
  claims instead of softening or guessing.
- Keep submission and confirmation distinct, and require evidence for both.
- Use synthetic fixtures in tests and redact logs.
- Verify changes with targeted tests, formatting, type checks, and a clean git
  diff before publishing.
