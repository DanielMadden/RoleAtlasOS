# RoleAtlasOS Search Extension

This Manifest V3 extension is the first working RoleAtlasOS search surface.

## Current behavior

- Searches Jobicy's permitted public API by keyword tag, geography, and
  industry.
- Follows Jobicy's opaque `nextCursor` without changing the active filters.
- Deduplicates appended results by job ID.
- Opens the canonical Jobicy listing and preserves attribution.
- Stores LinkedIn search plans locally and copies their terms for manual use.
- Does not request LinkedIn host access, inject a content script into LinkedIn,
  scrape LinkedIn pages, or automate LinkedIn actions.

LinkedIn explicitly prohibits browser extensions that scrape or automate its
pages. The policy is recorded in `src/shared/policy.ts` and covered by tests.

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

- Only the Jobicy API host is permitted.
- No content scripts are registered.
- Clipboard access is limited to an explicit click on a saved manual plan.
- Remote HTML is never rendered; job text is inserted with `textContent`.
- Job links are restricted to HTTPS URLs on `jobicy.com`.
- Search filters, page size, cursor length, and returned records are validated.
- No credentials, cookies, tokens, or browser-profile data are accessed.
