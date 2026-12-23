# Code maintenance

The current hosted app includes the public church site, website administration,
invite-only team accounts, pastoral and choir/media scheduling, personal lineups,
availability, cover/exchange requests, audit history and mobile layouts.

## Main files

- `src/`: the Vite/React website.
  - `main.jsx` (entry and CSS imports), `App.jsx` (providers and
    router) and `routes.jsx` (every hash route, with admin routes behind
    `components/admin/RequireAdmin.jsx`).
  - `pages/`: one component per public page; `pages/admin/` for the admin.
  - `components/layout` (header, footer, page wrapper), `components/sections`
    (hero, calendar, branches, media, watch hub), `components/common`,
    `components/media` (videos, YouTube), `components/forms`,
    `components/admin` (media picker, hero fields, framing dialog, admin forms)
    and `components/volunteers` (weekly planner and team sign-in: header,
    week views, meeting tiles, coverage, users, and `dialogs/`).
  - `context/SiteDataProvider.jsx` loads all saved configuration once and
    exposes save actions through `hooks/useSiteData.js`.
  - `hooks/usePlannerController.js` holds the planner state (screen, view,
    week, open dialog, unsaved team drafts) and every planner action; planner
    components read it through `hooks/usePlanner.js`.
  - `services/api.js` holds every website API request,
    `services/plannerApi.js` the planner requests and `services/youtube.js`
    the YouTube lookups.
  - `lib/` holds pure, Node-testable logic (branches, heroes, pastors,
    calendar grouping, `teamAuth.js` landing and sign-out, and `planner/`:
    dates, eligibility rules and the planner model); `config/site.js` holds
    static content and defaults.
- `worker/volunteers.mjs`: scheduling rules, account operations and access checks.
- `worker/volunteer-store.mjs`: hosted storage, session namespaces and optimistic concurrency.
- `worker/index.js`: hosted HTTP routes; `preview-server.mjs` is the local Node adapter.
- `vite.config.js` and `scripts/build.mjs`: Vite client build plus configuration, media, backup and runtime packaging.

## Checks

Run `npm test` before deploying. It checks all JavaScript source syntax, account
and scheduler workflows, role boundaries, data persistence, sign-out failures,
packaged runtime imports, stylesheet parity and the dynamic branch route.
`npm run test:volunteers` remains available for the account and planner tests.
`npm audit` checks dependency advisories. Mail serialization tests use an in-memory
transport and never send email.

For visual changes, check 320px and 390px phone widths as well as desktop. Include
open menus, user selection, assignment dialogs and long names. Keep optional
local duties separate from the critical pastor-in-charge status.

## Refactoring constraints

- Site administrators, pastoral schedulers, choir/media schedulers and volunteers
  retain their existing permissions. Serving skills never grant admin access.
- Volunteers see their own meeting occurrences and related lineups. Account
  registration stays admin-invited and requires approval.
- Preserve `volunteers/state.json`, `volunteers/private/`, configuration and backup
  keys. No schema migration or live-data reset is needed for this cleanup.
- Create a fresh hosted store adapter for each request so ETags cannot leak
  between editors. Do not silently retry or overwrite a conflict.
- Keep the website-admin and volunteer sessions separate; sign-out clears both
  before another account signs in.
- The old bulk-edit API remains supported and tested, but its obsolete browser
  table, draft tracking and CSS were removed after user management became a picker.
- The whole site, including the weekly planner, is React. Keep planner
  eligibility rules in `src/lib/planner/rules.js` in step with
  `worker/volunteers.mjs`. Planner UI tests render real components through
  `scripts/react-test-utils.mjs` (Vite SSR), so they need no browser.
- Keep media paths in `src` relative (`./assets/...`): `scripts/build.mjs`
  scans `src` to protect referenced media from deletion.
- To make a page-body image editable from "Photos within pages", render it with
  `components/common/PageImage.jsx` and list it in `PAGE_IMAGES`.
- Preserve the existing API contracts, hash routes, CSS, content and persisted
  data. Do not merge the website-admin and volunteer authentication systems.
