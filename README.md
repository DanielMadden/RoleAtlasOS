# RoleAtlasOS

RoleAtlasOS is a local-first, approval-gated assistant for discovering remote
jobs, explaining their fit, producing truthful job-specific resumes, and
helping a candidate complete permitted application workflows.

> Map the market. Find the fit. Apply with evidence.

The project is designed around one outcome: find worthwhile remote work without
turning the search into an exhausting stream of duplicated listings, vague
recommendations, or indiscriminate applications.

## Product principles

- **Remote is a hard gate.** On-site, hybrid, and "remote after training" roles
  do not enter the queue.
- **Eligibility is separate from remote status.** A remote job may still be
  limited to a country, state, time zone, or work authorization.
- **Fit must be explainable.** Every score identifies supporting experience,
  missing requirements, uncertainties, and whether the role is a strong,
  adjacent, stretch, or fallback fit.
- **Resume tailoring must stay true.** The system can select, reorder, and
  rephrase verified facts. It cannot invent skills, metrics, titles, dates,
  credentials, or experience.
- **Applications are approval-gated.** Discovery and preparation can be highly
  automated. External submission requires an explicit approval for that
  application and a source whose rules permit the action.
- **Form assistance uses site adapters.** A Chrome extension is the preferred
  application runner on permitted sites; general-purpose AI screen control is
  a fallback, not the primary workflow.
- **Completion requires evidence.** A click is not a submission. An application
  is confirmed only by a success page, confirmation identifier, or confirmation
  message.
- **Private data stays private.** Resumes, answer banks, referrals, credentials,
  browser state, and application history are not stored in this public repo.

## Initial target roles

The highest-priority search lane combines customer-facing work, software,
business systems, sales, implementation, and workflow improvement:

1. Solutions Consultant / Pre-Sales Consultant
2. Implementation, Onboarding, and Professional Services
3. Revenue Operations, Sales Operations, and CRM Operations
4. Business Systems and Product Business Analysis
5. Product Operations and Product Delivery
6. Customer Success and Technical Account work
7. SaaS Sales
8. Technical Project or Program Management
9. Enterprise Product or UX Design
10. Workflow Automation and AI Operations

Remote technical support, customer support, call-center operations, quality,
training, enablement, and general operations remain useful fallback lanes.

See [Role strategy](docs/ROLE_STRATEGY.md) for titles and scoring.

## How it will work

```text
approved APIs, feeds, alerts, and user-added links
                         |
                 source adapters
                         |
          normalize, expire, and deduplicate
                         |
          remote and eligibility hard gates
                         |
             explainable match ranking
                         |
                  candidate queue
                         |
          truth-constrained resume tailoring
                         |
            review and application approval
                         |
              permitted browser assistance
                         |
             submission evidence and audit
```

## MVP source strategy

The unified extension currently searches Jobicy, Remote OK, Remotive,
Arbeitnow, and configured Greenhouse, Lever, and Ashby employer boards. Sources
that need credentials, server-side rate limiting, or private configuration are
registered for the future local service rather than exposing secrets in the
browser. We Work Remotely remains disabled pending policy clarification.

LinkedIn and Indeed currently prohibit the scraping and automated activity this
product would otherwise need. Google Jobs does not provide a seeker-side job
search API. Those surfaces begin as manual link-outs or user-forwarded alerts,
not unattended browser automation.

See the full [source inventory](docs/SOURCES.md).

## Project status

The product definition is ready for review. One Manifest V3 extension now hosts
seven permitted discovery adapters, source-specific pagination, a central
remote-only gate, persistent search sessions, and local-only manual plans for
restricted or unsupported platforms. No application automation or
personal-data store has been implemented yet. See the
[extension README](apps/browser-extension/README.md).

## Documentation

- [Product definition](docs/PRODUCT.md)
- [Job-source inventory](docs/SOURCES.md)
- [Manual-platform DevTools research](docs/MANUAL_PLATFORM_RESEARCH.md)
- [Role strategy and ranking](docs/ROLE_STRATEGY.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Security, privacy, and automation policy](docs/SECURITY.md)
- [Recorded product decisions](docs/DECISIONS.md)
- [Roadmap and open decisions](docs/ROADMAP.md)

## License

[MIT](LICENSE)
