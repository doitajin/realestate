# Project memory — realestate (Payload 3 + Next 16)

Curated durable notes. Daily logs sit alongside as `YYYY-MM-DD.md`.

## Hard rules
- **Never run `git` unless the user explicitly asks.** Verify by reading files or
  running `tsc`/eslint — not `git status/diff`.
- Never delete or reorganise anything under `.workbuddy-ai/`.
- **NEVER send parallel `Edit` calls to the same file.** Concurrent edits race on
  a stale read and *silently drop* changes — several Edits reported "success"
  while the file kept the old text. Edit one file at a time, or rewrite it
  atomically with `Write`. Tell-tale symptom: a rendered page shows strings the
  source no longer contains.
- **Never leave an English string as a prop default** — it survives call-site
  cleanup and ships English onto `/ar`. Resolve defaults from the catalog inside
  the component (`eyebrow ?? t('locationEyebrow')`), or make the prop required.

## Database — this is a PUSH-managed dev DB
- `payload_migrations` holds a single `dev` / batch `-1` row: the schema came
  from drizzle push, **no migration has ever been applied here.** Running
  `payload migrate` would replay all 24 migrations and fail (their effects exist).
- `push` is off unless `PAYLOAD_DB_PUSH=true` (`src/payload.config.ts` L378).
- **No `pg_dump` on this box.** Back up with a JSON snapshot — see
  `scripts/apply-locale-migration.ts`.
- **Payload localizes into `<table>_locales`.** Adding `localized: true` to an
  existing field MOVES the column, so it needs a backfill or the data is
  orphaned. Collection `_locales` use `_parent_id integer`; ARRAY `_locales` use
  `_parent_id varchar` (matching the array's `id varchar`). The locale enum type
  is named **`_locales`** (`en`,`ar`) — not `enum__locales`.
- Localizing a `required` + `useAsTitle` field means its source column is no
  longer written: relax `NOT NULL` in the same migration (see `users.name` in
  migration `20260909_121500`, and `developers.name` in `20260915_130500`).

## Environment gotchas (this machine)
- Dev server: `npm run dev` → **localhost:3000**. **It dies when the shell call
  returns** — start it with `run_in_background: true`, not `nohup … &`.
- **A transparent proxy is exported via `HTTP_PROXY`/`HTTPS_PROXY`.** It rewrites
  localhost and injects `Refresh: 0;url=…`, turning `GET /` → 307 `/en` into an
  endless loop. With `curl` always pass `--noproxy '*'`. Node's global `fetch`
  ignores those vars, so prefer `fetch` in scripts.
- Turbopack compiles routes on demand; a cold route can take 30–60 s.
- `npm run build` ≈ 5–6 min; a killed build leaves `.next/lock`.

## Verification gates
- `npx tsc --noEmit` — the fast gate.
- `npx eslint <files>` — **1 pre-existing error in `ProfileForm.tsx:47`**
  (setState-in-effect); everything else is warnings. Don't attribute it to your work.
- `npx tsx scripts/verify-locale-parity.ts` — **data** coverage per localized path.
- `npx tsx scripts/audit-localized-flags.ts [--triage]` — the **inverse** gate:
  walks all 33 collections + 2 globals and reports text fields lacking
  `localized: true`. `--triage` splits the raw content bucket into
  SECRET / MACHINE / IDENTITY / ADMIN-ONLY / TRANSLATABLE so the actionable list
  stays short. It awaits the config (the default export is a **Promise** — reading
  `.collections` off it yields `undefined` and a silent "0 findings") and exits 2
  rather than report a false pass.
- `node scripts/verify-admin-i18n-keys.cjs` — **admin/dashboard key gate**. Checks
  every `t('…')` call site resolves in both locales, en/ar parity, and that no
  `admin.*` key has crept back into the Payload catalog (where it would be
  stripped by the client filter). Namespaced keys are ALWAYS prefixed with their
  namespace — next-intl resolves relative to it, and our keys contain dots
  themselves (`t('groups.overview')` under `dashboard`).
- `node scripts/verify-detail-render.cjs` — **rendered chrome**. Needs a running
  server (`BASE_URL`, default `http://localhost:3000`).
- **When grepping fetched HTML for leaked copy, strip `<script>…</script>`
  first.** next-intl serialises the message catalog into the RSC payload, so a
  *key* like `ownershipFreehold` or `factProjectTypeResidential` matches a
  `Freehold`/`Residential` needle and fakes a leak that isn't in the DOM.
- **No `tests/` directory in this tree**, so all three test configs match nothing.
  `docs/i18n-hardcoded-audit.md` cites six verification scripts that do not exist
  here; its "RESOLVED" status covered `src/collections/` only.

## Conventions
- **Frontend validation is JS-driven.** Forms set `noValidate` + `useInlineForm`
  (`src/lib/useInlineForm.tsx`) + Zod (`src/lib/schemas.ts`). Never rely on native
  `required`/`type="email"` — it runs first and swallows the styled errors.
- Zod messages must be localised: schemas take an optional `ValidationT`
  (`src/lib/validation.ts`). Exported consts are derived from factories.
- **Enum vocabulary**: Payload stores `viewType`, `orientation`,
  `constructionStatus`, `projectType`, `ownershipType`, `pricePeriod`,
  `listingCategory` as locale-independent slugs. Never render the slug, and never
  `slug.replace(/_/g, ' ')`. Resolve via the `enums` message namespace using
  `enumLabel()` / `enumLabels()` (`src/lib/enumLabels.ts`), which allow-lists the
  slugs and degrades to a de-slugged string for unknown values.
- **ICU plural gotcha**: English copy in `messages/*.json` must avoid ASCII `'`
  — MessageFormat treats it as a quoting character. Use `’` (U+2019).
- **Line endings differ per file — sniff, never assume.** `messages/*.json` are
  **LF**; `src/i18n/collections.{en,ar}.json` are **CRLF** (1426 lines, 0 bare LF).
  Rewriting the CRLF pair with an LF stringify silently reformats 1424 keys.
  Re-`JSON.parse` after any text-level edit. `messages/{en,ar}.json` is what
  next-intl loads; `src/i18n/messages.{en,ar}.json` is a flat-dotted-key legacy
  file for auth/rbac/profile only. Collection admin labels live in
  `src/i18n/collections.{en,ar}.json` (1424 keys, exact en/ar parity).
- Client components need `useTranslations`; server components `getTranslations`.
- **Never put `*/` inside a JSDoc block.** A doc line mentioning
  `admin.*/collections.*` closed the comment early and turned the remaining prose
  into code (25 TS errors). Quote it as `admin.* / collections.*` instead.
- **Image-only uploads**: add `filterOptions: imageOnlyFilterOptions` +
  `validate: validateImageOnly`; `applyImageOnlyUploadGuards()` in
  `src/payload.config.ts` injects the client guard (throws at boot if it matches
  0 fields). That post-sanitize step is the hook for cross-cutting field tweaks.
- Smoke-test config wiring with `npm run generate:importmap`.

## Payload admin i18n — the client filter trap (learned 2026-09-15)
- **Custom keys in the Payload catalog NEVER reach the browser.** For
  `context: 'client'`, `getTranslationsByContext()` runs `filterKeys()` against
  `clientTranslationKeys` — a hardcoded whitelist of *Payload's own* keys.
  Measured against this project's real config: merged keys **1491**, surviving
  client filter **11**, custom `collections.*` keys surviving **0**. So a client
  component calling `t('admin.logout.label')` renders the literal key string —
  worse than the hardcoded English it replaced. `context` is `'api' | 'client'`
  (there is no `'server'`); the non-client branch returns translations unfiltered.
- The `collections.*` catalog keys still work because they are resolved
  **server-side** into `{en, ar}` label objects (`unflattenCollections()` in
  `src/i18n/index.ts`) and reach the UI via Payload's `getTranslation()` — never
  through a client `t()`.
- **Therefore: admin *client* components carry their own table.**
  `src/lib/adminI18n.ts` exports `ADMIN_LABELS = {en, ar}` (56 keys) +
  `useAdminT()`, which reads `useTranslation().i18n.language` (that part *is*
  available client-side) and interpolates locally. Same pattern as the
  pre-existing `INSIGHT_LABELS` in `src/lib/admin/insights.ts`.
- **Payload `t()` semantics** (from `@payloadcms/translations` `init.js`):
  the key is split on **`:`** (colon), not `.`, then looked up as a literal flat
  key — which is why our flat `collections.x.y` keys resolve. Interpolation is
  **`{{var}}`**, NOT ICU `{var}`. Plurals use `_zero`/`_one`/`_two`/`_few`/
  `_many`/`_other` suffixes on the final segment, driven by `{ count }`.
  `useTranslation<TAdd, TKeys>()` accepts a second generic for custom key unions.

## Localization state (as of 2026-09-15)

- Config correct: `locales: [en, { ar, rtl: true }]`, default + fallback `en`.
- Schema flags done for developers/projects/properties, migration
  `20260915_130500_add_content_locale_tables.ts` applied, en/ar content at parity.
- **Frontend detail pages are DONE** — property and project paths fully wired.
  Gate result: 23/23, 23/23, 20/20 Arabic chrome present; 213 forbidden-English
  checks clean; `/en` unregressed.
- Deliberately still unlocalized: `properties.address.*` (city/wilayat/…) are
  match keys in `src/lib/propertyPreferenceMatch.ts`; `customFieldValues` is a
  plain `json` column.
- **Not exercised by seed data** (source-verified only): `PropertyDocumentList`,
  `verifiedListing`, `MediaEmbedList` videos branch, `ProjectSitePlanSection`,
  `downloadBrochure` — 0 rows / all `null`. The property/project LIST pages,
  cards, filters and dashboards were never audited.
- **Admin/Payload component layer DONE** (2026-09-15): 7 components wired to
  `ADMIN_LABELS` (`AIStatusPanel`, `RbacFieldsNote`, `PropertyLocationPicker`,
  `IconPicker`, `AIModelSelect`, `AdminLogoutLink`, `AINotConfiguredNotice`) plus
  the dashboard `ReviewsQueue` (next-intl `reviewsQueue` namespace + `status.flagged`).
  Corrections to the earlier "6 components" claim: **`insights/Charts.tsx` was a
  FALSE POSITIVE** (every string is a prop; the caller supplies them),
  **`InsightsView.tsx` was already localised** via `INSIGHT_LABELS`,
  **`IconPicker`/`AIModelSelect`/`ReviewsQueue` were MISSED**, and
  **`AINotConfiguredNotice` is dead code** — registered nowhere, only cited in
  `docs/Central-AI-Configuration-Plan.md`.
- **Field-flag audit result (164 unlocalized text fields):** triaged to
  SECRET 58, MACHINE 46, IDENTITY 30, ADMIN-ONLY 11, **TRANSLATABLE 19**.
  The 19 are the only genuine candidates: `global:seo-settings.defaultTitle/
  defaultDescription`, `global:site-settings.{address, maintenanceMessage,
  legal.registeredAddress, legal.dpoName, pageSeo[].title, pageSeo[].description}`,
  `notification-templates.{name,subject,body}`, `notifications.title`,
  `property-custom-fields.{defaultValue,placeholder,unit,options[].label}`,
  `reviews.{title,comment,responseBody}`. **Not yet actioned** — localizing a
  field MOVES its column, so each needs a migration + backfill.
  Note `properties.address.*` is IDENTITY on purpose (match keys in
  `src/lib/propertyPreferenceMatch.ts`), and `users.{salt,hash,mfaSecret,…}` +
  `site-settings.{storage.*,theme.*,ai.aiApiKey}` must NEVER be localized.
