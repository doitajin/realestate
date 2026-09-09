# Diagnose and Fix Blank Payload Globals

## Goal and Confirmed Scope

Restore local-development rendering of `/admin/globals/site-settings` and `/admin/globals/seo-settings`, including their permitted fields. The user reports both pages are entirely blank after reload while `/admin` works, with no current browser-console or terminal errors.

Root cause is not established. Runtime reproduction is the first mandatory gate; do not implement a speculative field, dependency, or schema fix.

## Evidence and Boundaries

- Both globals are registered in `src/payload.config.ts`. Site Settings has native fields and tabs; SEO Settings has four native fields and no custom components. The shared failure makes Site Settings-only controls an unlikely primary cause.
- Generated admin wiring in `src/app/(payload)/layout.tsx` and `admin/[[...segments]]/page.tsx` delegates to Payload normally. Local custom components are registered in `admin/importMap.js`.
- Data flow: proxy authentication/MFA -> Payload RootLayout/RootPage -> global DocumentView -> global read, permissions/preferences/locking, form initialization -> client rendering.
- Installed Payload `getDocumentData` catches global-read exceptions and logs them server-side. `DocumentView` catches some later failures and can implicitly return undefined. This can omit document content, but does not alone explain the missing sidebar.
- `.next/dev/logs/next-development.log:10` records `Router action dispatched before initialization` during webpack hot reload. It is a lead, not proof of the current failure; persistent reload failure and a working dashboard weaken this explanation.
- Database push is opt-in. Repository migration coverage appears incomplete for some Site Settings fields, but SEO's base fields are covered. Actual database drift is unverified. The lock-column rationale in `src/migrations/20260909_160000.ts` conflicts with installed Payload's textual `globalSlug` locking model; do not add global foreign keys based on that comment.
- `src/lib/env.ts` only warns about a weak secret outside production; this warning does not establish the local blank-page cause. Do not rotate secrets as part of this task.

## Execution Steps

1. Recheck worktree state and preserve concurrent changes. Identify the active dev URL, process/bundler and authenticated role without exposing secrets. Use the existing authenticated browser when possible. Do not seed users or save globals in the user's database. If an authenticated browser cannot be accessed, request access or a sanitized DOM/network capture and stop rather than guessing.
2. Capture the failure before restarting or clearing caches. Compare dashboard, both globals and one existing collection edit page. Attach browser `pageerror`, console and failed-request listeners before navigation. Record final URL, status, timing, redirect chain and document/RSC completion; do not retain cookies, credentials, or settings response bodies.
3. Inspect blank-page DOM for `.template-default`, `.template-default__wrap`, `#nav-toggler` and form controls. Determine whether content is absent, pending, or present but hidden; inspect computed visibility only if it exists. Correlate each navigation with fresh server logs. A 200 response is not sufficient evidence of successful rendering.
4. Trace only the failing boundary. For completed but empty document output, inspect caught exceptions in installed `@payloadcms/next/dist/views/Document/getDocumentData.js` and `Document/index.js` with a debugger. For pending requests, locate the awaited stage. For missing outer shell, trace RootLayout/RootPage and shared providers. Use authenticated read-only global API checks to distinguish data retrieval from admin rendering; record success/error metadata, not sensitive document contents.
5. If evidence identifies database failure, compare actual columns and migration history with sanitized Payload schema using read-only queries. If evidence instead reproduces an HMR/bundler issue, compare a controlled fresh run using the existing `dev` and `dev:webpack` scripts, one server at a time and without deleting the user's cache initially. Do not change dependencies merely because an old log contains a router error.
6. Establish one reproducible mechanism, then apply the smallest correction at its owning layer. Likely candidate boundaries are `next.config.ts`, development scripts, shared admin providers/config, or a specifically proven database discrepancy; the file set must follow evidence. Read installed Next.js guidance before framework changes. Preserve generated entrypoints, import-map generation, authentication, MFA and role restrictions. Do not directly patch node_modules; any proven upstream workaround must be reproducible through existing patch-package practices or a verified compatible release.
7. Add focused regression coverage to `tests/e2e/admin.e2e.spec.ts` or a nearby dedicated globals spec. Run only against an explicitly isolated test database: existing `tests/helpers/seedUser.ts` deletes/recreates a user. Reuse existing login utilities and fix only blockers needed for these tests. Assert the admin shell, Site Settings `companyName`, and all four SEO controls after direct navigation, dashboard navigation and reload. Exercise the affected rendering path rather than only HTTP status. Add a targeted lower-level test if the confirmed fix has a deterministic unit reproduction.

## Acceptance and Validation

- Both global pages render navigation, title and expected editable controls for admin/super_admin; no unhandled browser errors or correlated document-loading errors.
- Site Settings native and custom-control tabs render in English and Arabic. Provider-dependent controls remain conditional; AI settings remain super_admin-only, and credentials are not exposed to unauthorized roles.
- Dashboard and a collection edit page still work. If HMR is the proven cause, verify repeated refresh/navigation after a controlled hot update as well as cold load.
- On isolated test data only, save and reload a harmless setting to prove form submission still works. Never change actual site configuration for verification.
- Run focused Playwright tests, `npm run typecheck`, and lint on changed files. Run a production build if framework/config/dependency changes warrant it, with valid dedicated environment configuration. Report unrelated failures separately.

## Rollout, Safety and Stop Conditions

- No planned content/schema migration, redesign, permission broadening, generic error-boundary addition, AI-plugin removal, or broad dependency upgrade.
- If schema drift is confirmed, require a backup and reviewed targeted migration before writes; do not enable automatic schema push as a blanket fix. Preserve existing data and document rollback for that specific migration.
- Code/config rollback restores only this task's changes. Dependency changes must include a consistent lockfile and account for existing version-specific patches.
- If the symptom cannot be reproduced or no mechanism is proven, stop with the captured evidence and exact missing runtime observation. Do not label historical warnings or migration comments as the root cause.
- Completion report must distinguish verified root cause, actual changes, tests run and remaining limitations. Planning has made no source or database changes.
