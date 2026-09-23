# Project memory — realestate (Payload 3.88 + Next 16 + Postgres)

Narrative → daily logs; i18n audit method → `i18n-coverage-audit` skill.

## Hard rules
- Never run `git` unless asked; never delete/reorganise `.workbuddy-ai/`.
- Never parallel-`Edit` one file (stale-read race drops changes) — sequential, or `Write`.
- No English string as a prop default. No `*/` inside a JSDoc block.
- **A PASS is not coverage** — break-test every gate that passes. **One bug has many shapes** — enumerate before closing the class.
- A display filter is not an access boundary — check the *field*'s `access`.
- A `json` field enforces nothing inside itself — use `beforeValidate`.
- Anything changing *who is signed in* → `hardNavigate()` (`src/lib/sessionNav.ts`), never `router.push()`+`refresh()`.
- A secret is correct only if you can name its single decrypt site (`src/lib/ai/crypto.ts`).
- A count is not a sequence — `generateReference(prefix, count+1)` re-issues taken numbers after any gap → 500 on the public lead form. Use `nextReferenceSequence()` (`lib/format.ts`).
- A unit test can encode the bug — grep tests for the old contract when you change one.
- **daisyUI 5 `.skeleton` sets no `display`** — a bare `<span>` collapses and `height`/`width`/`aspect-ratio` are ignored. `src/components/Skeleton.tsx` forces `display: block`; keep it that way.
- **A skeleton must match the real card's outer classes and aspect ratio** — a differently-sized placeholder still shifts layout, which is the whole point.
- **Payload admin (`/admin`) has no daisyUI.** Use `ShimmerEffect` / `StaggeredShimmers` from `@payloadcms/ui` + `var(--theme-*)`; `.skeleton` and `bg-base-100` do not exist there.
- **`next/dynamic` + `ssr: false` is a hard build error in a Server Component** (Next 16). Put the lazy imports in a `'use client'` module — see `src/components/charts/LazyCharts.tsx`.
- `loading.tsx` must not be added blanket at `(frontend)/[locale]/` — it also covers `(auth)/login` etc. Add per route. Label it via `getLoadingLabel()` (`src/i18n/loading.ts`), never a literal.
- **`loading.tsx` bodies may be inlined** into shared `[root-of-the-server]`/`src_*.js` chunks rather than split into a standalone `_loading_tsx_` chunk (esp. root-level/shared boundaries like `(dashboard)/[locale]/dashboard` and `(frontend)/[locale]`). A missing `_loading_tsx_` chunk is **NOT** "not built" — confirm via unique-content grep (`TableSkeleton` is used only by the dashboard boundary; the generic frontend boundary uses `px-4 py-8 md:py-12`).
- **Safe-delete hook blocks `rm -rf .next`** (bulk >50 files → "Permission denied" / SIGTERM non-interactively). A clean rebuild via `rm` needs the user's interactive confirmation; otherwise build WITHOUT `rm`, or use a temporary `distDir`. A frozen `.next` can mask newly-added route files in artifact greps.
- **Never `TaskStop` a `next build` during "Finalizing page optimization"** — it truncates `.next/dev/types/validator.ts` (tsconfig `include`s `.next/dev/types/**/*.ts`), breaking `tsc`/`next build` type-check until that single file is deleted (`rm -f .next/dev/types/validator.ts`).
- **`loading.tsx` and `error.tsx` take NO `params`/`searchParams` in Next 16.** A signature like `({ params }: { params: Promise<{locale}> })` compiles, the build passes, and the boundary 500s at runtime with `TypeError: Cannot destructure property 'locale' of '(intermediate value)' as it is undefined.` — because Next renders `Loading()` with no props. No static gate catches this; only a real server/browser request does. Read the locale via `getLocale()` from `next-intl/server` (request-scoped config, works inside the Suspense fallback) — see `src/i18n/loading.ts`. The same trap applies to any `loading.tsx`/`error.tsx` that tries to read route params.

## `localized` fields
- Handing `{en,ar}` to one JSON-stringifies it into the default-locale row (no split). Write per locale (`locale:` on create/update); `localized + required` is enforced per locale row, so resend it on every extra-locale write.
- Read side the row holds a *string*: unwrap with `parseLocalizedJson()`/`localizedText()` (`src/i18n/localized.ts`). `localizedText` collapses to `en`; `pickLocalized` honours the locale. Rich text nests the map *around* the state.
- Not a translation table — resolve per locale; cache keys include the locale.
- `substituteTokens` ships an unresolved `{{token}}` verbatim — use `localizedValueFor(v, locale)`, not `localizedValue()`.
- Notification links are locale-prefixed centrally in `notifyUser` — pass a locale-less path. Bilingual copy via `tBoth()` from `@/i18n`.

## Database
- DB `realestate_fresh` (PUSH-managed). `payload_migrations` has one `dev`/batch `-1` row → `payload migrate` replays all 24 and fails; apply SQL with `scripts/apply-locale-migration.ts`. Push only when `PAYLOAD_DB_PUSH=true`. Snapshots → `.workbuddy-ai/backups/<label>/`.
- `payload migrate:create` unusable — take shapes from a scratch DB with `PAYLOAD_DB_PUSH=true`.
- A `select` field is a Postgres ENUM — cannot hold discovered values; use `text`.
- Localizing a field MOVES its column to `<table>_locales` → migrate + backfill.
- psql/pg_dump/pg_restore: `C:\Program Files\PostgreSQL\18\bin`. **Node `pg` ≠ libpq**: `sslmode=require` is read as `verify-full` and fails on Aiven's self-signed Project CA — append `uselibpqcompat=true`.

## Gates
`npm run typecheck` (green as of 2026-09-23) · `npm run test:unit` · `audit-frontend-hardcoded` · `audit-localized-flags` · `verify-admin-i18n-keys` · `verify-collection-labels` · `verify-ai-key-invariants` · `verify-localized-integrity --fix` · `verify-notifications` + `verify-detail-render` (both need a dev server) · `verify-locale-parity` (reads CMS content; currently FAILs on 18 Arabic-incomplete paths — pre-existing, unrelated to code).

## Open
- Enum slugs leak into template tokens (`{{enquiryType}}` → `general` in the Arabic body) — needs per-locale `templateData` + enum labels readable by `t()`.
- `tests/int/reviews.int.spec.ts` times out → `afterAll` never runs → leaks `it-rev-*` rows.
- **`/en/dashboard/agent` renders "Something went wrong" for a Super Admin** (found on the production demo 2026-09-23); `/en/dashboard/agent/leads` works. The agent overview page probably assumes `role === 'agent'` and dereferences null. Not yet reproduced locally.
- Icon set has an invalid SVG arc: console error `<path> attribute d: Expected arc flag ('0' or '1')` — path ends `… 7 10 7a9 0 0 0 3.4-.66`.

## Demo environment
- `https://realestate.gazellespc.com` (root 307 → `/en`). Demo credentials are in `docs/platform-overview.html`, not here.
- The demo login is a **Super Admin**, so it reaches `/dashboard/admin*` but *not* the customer dashboard (by design: `role !== 'customer'` → redirect to login) and the agent overview currently errors.

## Conventions
- Validation is JS-driven (`noValidate` + `useInlineForm` + Zod, `src/lib/schemas.ts`).
- Enums (`viewType`, `orientation`, `constructionStatus`, `projectType`, `ownershipType`, `pricePeriod`, `listingCategory`) are locale-independent slugs — use `enumLabel()`/`enumLabels()`.
- `messages/*.json`: `’` not ASCII `'` (MessageFormat), LF; `src/i18n/collections.*.json` + `scripts/*.ts` CRLF. `messages/{en,ar}.json` is what next-intl loads; `src/i18n/messages.*.json` is legacy.
- Admin labels wire at config time (`labels['<slug>'].fields.<name>` / `.descriptions.<path>` / `.options['<f>']['<v>']` / `.tabs.<key>`); a missing entry is `undefined`, not an error. Custom keys never reach the browser → `ADMIN_LABELS` + `useAdminT()`.
- **Adding markup that uses a class name does not mean the class exists.** After a rewrite that removed the only user of `.btn`/`.hero-cta`, the rules were deleted; new buttons rendered as bare inline anchors (21 px, no padding) while structure/toggle checks still passed. Measure `getBoundingClientRect()` per element when verifying a UI addition.
- **Playwright: wait for hydration before clicking a form** — `waitForFunction(() => { const f = document.querySelector('form'); return f && Object.keys(f).some(k => k.startsWith('__react')) })`. Clicking too early triggers a native GET submit, which puts form fields (incl. passwords) in the URL and looks exactly like a security vulnerability. It is a timing signature, not a bug.
- Browser tests must run over `file://` here — `localhost`/`127.0.0.1` is blocked in the sandbox (502).
