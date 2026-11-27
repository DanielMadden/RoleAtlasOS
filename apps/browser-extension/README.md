# RoleAtlasOS Unified Search Extension

This is the single Manifest V3 extension for RoleAtlasOS browser capabilities.
New permitted sites are added as internal adapters; they do not become separate
extensions.

## Enabled discovery adapters

| Source | Search and pagination behavior |
| --- | --- |
| Jobicy | Keyword, geography, and industry parameters; provider-owned opaque cursor |
| Remote OK | Public feed; local filtering and cached client-side pagination |
| Remotive | Documented search/category parameters; cached client-side pagination |
| Arbeitnow | German or UK feed; provider page pagination |
| Greenhouse | One configured employer board; local filtering and pagination |
| Lever | One configured employer site; provider offset pagination |
| Ashby | One configured employer board; local filtering and pagination |

The background service worker owns each search session. Its source, validated
filters, provider cursor, adapter version, cached snapshot, and deduplicated
results survive popup closure in `chrome.storage.session`. IDs use
`source:external-id` form so two providers cannot collide.

Fully remote is a hard gate. A normalized listing reaches the visible queue
only when its workplace status is explicitly `remote`. Hybrid, on-site, and
unknown records are excluded.

## Other platforms

The same popup stores local, copyable search plans for LinkedIn, Indeed, Google
Jobs, Glassdoor, ZipRecruiter, major remote boards, staffing firms, specialist
sales/product/design boards, public-sector sites, and freelance marketplaces.
These plan definitions do not grant host access or inspect those pages.

Himalayas, Adzuna, Jooble, Careerjet, USAJOBS, and ReliefWeb are marked
`backend_required`. They need credentials, server-side controls, or a local
service and are intentionally not executable in the browser. We Work Remotely
is marked `policy_review` and remains disabled pending clarification of its
service restrictions.

LinkedIn and Indeed remain link-or-alert-only under their current published
rules. The extension requests no access to LinkedIn, Indeed, Google Jobs,
Glassdoor, or any other manual platform.

## Development

```bash
cd apps/browser-extension
npm install
npm test
npm run test:runtime
```

Load `apps/browser-extension/dist` from `chrome://extensions` using **Load
unpacked** after running `npm run build`.

## Security properties

- One extension and one audited adapter registry.
- Exact, optional API-only host permissions requested when the user starts a
  search for one of the seven enabled source families.
- No content scripts or remotely hosted executable code.
- No provider credentials, cookies, tokens, passwords, or browser-profile data.
- HTTPS destination allowlists, bounded response sizes, timeouts, and validated
  filters, board identifiers, cursors, records, and canonical URLs.
- Remote HTML is reduced to plain text and rendered only with `textContent`.
- Clipboard access occurs only after the user clicks a saved manual plan.
- Public employer-board APIs are discovery-only; credentialed application APIs
  are not called from the extension.
- Synthetic provider fixtures cover every executable adapter.
