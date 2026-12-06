# Project memory — realestate (Payload 3.88 + Next 16 + Postgres)

**This file is deliberately short.** Full detail lives in
`.workbuddy-ai/memory/topics/*.md` (read on demand) and the daily logs:

| topic file | covers |
|---|---|
| `next16-loading-and-build.md` | standalone output, `npm run start` is broken, `tests/int`/jsdom, skeleton rules, `sw.js`/`respondWith` rules |
| `payload-and-db.md` | Aiven vs local DB, migrations, pooling, gateway traps |
| `conventions-and-testing.md` | the i18n/validation debt list, form + API error conventions |
| `deck-building.md` | pitch deck pipeline |

Narrative → `.workbuddy-ai/memory/YYYY-MM-DD.md`. i18n audit method → `i18n-coverage-audit` skill.
Architecture reference → `docs/reference/*.md` (01…09; 09 = known gaps & fixed incidents).

## Working rules
- Never run `git` unless asked; never delete/reorganise `.workbuddy-ai/`.
- Never parallel-`Edit` one file (stale-read race) — sequential, or `Write`.
- **Never `Write` a multi-section file to change one section** — it silently destroys the rest. Use
  `Edit`. (Cost a full recovery of `topics/next16-loading-and-build.md` on 2026-09-27.)
- No English string as a prop default. No `*/` inside a JSDoc block.
- **A PASS is not coverage** — break-test every gate that passes. **One bug has many shapes** —
  enumerate before closing the class. **A unit test can encode the bug** — grep tests for the old
  contract when you change one.
- **`http_code` is not evidence.** The app renders its not-found page with **200**, so a status-code
  gate proves nothing; assert on `<title>`/body or query the Local API. (`docs/reference/09` §14, §16.)

## Highest-value traps
- **`NODE_ENV=production` in `.env`** → port 4000 is a `next start` production build and Payload's
  config is baked at build time. After any schema change `npm run build` is **required**, or every
  detail page 404s while the Local API still resolves.
- **Localizing a field moves its column** into `<table>_locales`. `fallbackLocale` falls back the
  *value*, never the *lookup* (`getTableColumnFromPath` pins `_locale = locale`) — so localizing
  `slug` retires every URL that used the other locale's value. Use `resolveSlugWithFallback()`.
- **A relationship comes back POPULATED** from `payload.find` (an object, not an id), so
  `row.category !== id` is always true and re-writes every row — normalize with `relationshipId()`.
  And a relation reaches the frontend **only if `publicDto.ts` copies it**: adding it to a
  collection config does nothing, because the DTO is an allow-list. Grep the DTO when a field
  "isn't showing". Topic: `topics/payload-and-db.md`.
- **`scripts/seed-all.ts` is create-only** — a row that predates a new field keeps it empty forever
  unless you add a backfill branch. Its mapping tables were typed as objects holding strings, so
  every lookup silently yielded `undefined`; and `featureMapping` cross-referenced *amenity*
  category slugs. Detail in `topics/payload-and-db.md`.
- **A localized + `required` field is `NOT NULL` in `_locales`** — omitting it in that locale is a
  hard validation error. That is why `slug` is localized but **not** required.
- **Next 16.3.4 gives `generateMetadata` a decoded `params.slug` but the body an encoded one** for
  non-ASCII segments → soft 404. Run every dynamic segment through `decodeSlug()` in **both**.
- **Only 4 of 13 `slug` fields are URL-addressed** (`properties`/`projects`/`developers`/`locations`);
  the other 9 are taxonomy keys filtered by **id**.
- **A hook writing the user row on the login path MUST forward `req`** (Payload's login holds that
  row locked in its own transaction → silent self-deadlock, login hangs forever). Method:
  `payload-auth-hook-row-lock` skill.
- **A display filter is not an access boundary** — check the *field*'s `access`. A `json` field
  enforces nothing inside itself — use `beforeValidate`.
- **A count is not a sequence** — `generateReference(prefix, count+1)` re-issues taken numbers after a
  gap → 500 on the public lead form. Use `nextReferenceSequence()`.
- **Never hardcode `preferredLanguage: 'en'`** — it decides the language of every email/notification
  the account receives. Take it from the request locale.
- **Anything changing *who is signed in*** → `hardNavigate()` (`src/lib/sessionNav.ts`).
- **A secret is correct only if you can name its single decrypt site** (`src/lib/ai/crypto.ts`).
- **CSP `frame-src` must include `'self'`** — PDF floor plans are framed same-origin
  (`/api/media/file/…`). Pinned by `tests/unit/cspFrameSrc.test.ts`; `docs/reference/09` §17.1.
- **A service worker's `respondWith` promise *is* the page's `fetch()` promise.** Never reject from
  inside it (`Uncaught (in promise)` blamed on `sw.js`, and it masks `TypeError: Failed to fetch`);
  never hand it `undefined` (the fetch never settles). Passthrough branches must `return` *before*
  entering `respondWith`, and any branch that enters it must end in a Response — `Response.error()`
  as the last resort. Pinned by `tests/unit/serviceWorkerOfflineFallback.test.ts` (18, break-tested);
  `docs/reference/09` §18.
- **Pool sizing is per process**: `DB_POOL_MAX` → `(DB_POOL_TOTAL_CONNECTIONS − 4) /
  DB_INSTANCE_COUNT` → **8** (`src/lib/dbPool.ts`). The Aiven instance caps `max_connections` at 20
  and a saturated pool surfaces as a bare **500** on whichever endpoint is serving. Raise
  `DB_INSTANCE_COUNT` when adding replicas. `docs/reference/09` §17.2.

### i18n / validation conventions (the debt list)
- `messages/{en,ar}.json` are edited **only** through `scripts/add-message-keys.ts`.
- **There is no English validation default and no per-locale file under `src/i18n/`.** `t` is a
  **required** param on every `make*(t)` factory — omitting it is `TS2554`, not silent English.
- **The API returns codes, never prose.** Emit `API_ERRORS.*` (`src/lib/apiErrors.ts`) and localize
  client-side (`.workbuddy-ai/memory/topics/conventions-and-testing.md` lists the sites that still
  do not).
- **A server-side `Validate` message cannot live in the label catalogue** (`applyCatalogLabels` only
  touches `label`/`admin.description`, and `verify-collection-labels` PART D rejects inline
  `{en, ar}` in `src/collections|globals`). Put it in a `src/lib/*` module + `pickLocalized()`;
  precedent `UPLOAD_MESSAGES`, `PAGE_SEO_MESSAGES`.
- `z.string().min(1, msg)` localizes only the *empty* case — use `requiredField(label, t)`.
- `useInlineForm.revalidate(name)` reads the render closure (a keystroke behind) — pass `(name, next)`.
- **`localized: true` on a locale-independent field is a modelling error** (phone, URL, customer free
  text), not a content gap. A person's *name* stays localized.

## Gates
`npm run typecheck` · `npm run test:unit` (**266 tests / 19 files**) · `npm run lint` (0 errors,
~950 pre-existing `no-explicit-any` warnings) · `npm run build` ·
`audit-frontend-hardcoded` · `audit-localized-flags` · `verify-admin-i18n-keys` ·
`verify-collection-labels` · `verify-ai-key-invariants` · `verify-localized-integrity --fix` ·
`verify-slug-localization` (needs a DB) · `verify-locale-parity` (**GREEN**) ·
`verify-notifications` + `verify-detail-render` (need a dev server) ·
`verify-slug-urls-live.ts` (144/144).

**The DB is remote Aiven, not local docker** (`.env` → `DATABASE_URL`, *not* `DATABASE_URI`;
`Glob` for `.env*` silently skips it — use `ls`). `pg_dump`/`docker` are absent, so
`scripts/backup-db.sh` cannot run; `apply-locale-migration.ts` snapshots to
`.workbuddy-ai/backups/<ts>/` and that is the rollback artefact. `npm run test:int` cannot run here.

**Arabic content lives in `scripts/seed-arabic.ts`** (idempotent, additive — writes `ar` rows only).
Extend it; never patch the DB by hand or the fix evaporates on the next seed. Arabic URL slugs are
**derived** there via `slugifyLocale(arTitle, 'ar')`, not hardcoded. Caveat: `verify-locale-parity`
being green is *coverage*, not translation — `media.alt`/`caption` are still filename placeholders.

## Demo
`https://realestate.gazellespc.com` (root 307 → `/en`). Credentials in
`docs/platform-overview.html`. The demo login is a **Super Admin**: reaches `/dashboard/admin*`, not
the customer dashboard (by design), and the agent overview currently errors.

**One password covers one role.** The demo account is a super_admin, so it can photograph the admin
surfaces *and* the public site — but `customer/page.tsx` guards `role !== 'customer' → redirect`, so
`/dashboard/customer` **silently renders the admin Control Center** for it. Never trust a capture run
that "succeeded": open the PNG. The agent accounts (`*.realestate.om`) were created outside the seed
scripts, so no password is recoverable from the repo.

## Screenshots for `docs/platform-overview.html`
`scripts/_shot-capture.ts` — reads `SHOT_ADMIN_EMAIL` / `SHOT_ADMIN_PASSWORD` / `SHOT_AGENT_*` from
`.env.shots` (which `.gitignore` does **not** cover: only `.env` and `.env*.local` are ignored, so
delete it afterwards), logs in through the UI, then writes the 8 PNGs into `docs/shots/`.
Downscale to 1440 px with `sharp` before committing — the 2× device-scale captures are ~6 MB, 1440 px
is ~2.3 MB and still crisp.

The doc's loader walks `png → jpg → jpeg → webp` for `shots/<data-shot>.png`; a figure with no file
keeps its labelled placeholder. A missing id therefore costs 4 404s — expected, not a fault.

**Open risk:** `SENTRY_DSN` is unset → 500s leave no durable trace, and there is no 5xx alert.
