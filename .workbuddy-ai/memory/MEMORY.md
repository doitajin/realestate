# Project memory — realestate (Payload 3 + Next 16)

Durable rules only. Status, inventories and narrative live in the daily logs
(`YYYY-MM-DD.md`) — read the most recent one before resuming localization work.

## Hard rules
- **Never run `git` unless the user explicitly asks.** Verify by reading files or running `tsc`/eslint.
- Never delete or reorganise anything under `.workbuddy-ai/`.
- **Never send parallel `Edit` calls to the same file** — they race on a stale read and *silently drop* changes (tool reports success, file keeps old text). One file at a time, or rewrite with `Write`.
- **Never leave an English string as a prop default** — it survives call-site cleanup and ships English onto `/ar`. Resolve inside the component (`eyebrow ?? t('locationEyebrow')`) or make the prop required.
- **Never put `*/` inside a JSDoc block** — it closes the comment early and turns prose into code. Write `admin.* / collections.*`.

## Database — PUSH-managed dev DB
- Live DB is **`realestate_fresh`**. `payload_migrations` holds one `dev` / batch `-1` row: the schema came from drizzle push and **no migration has ever been applied**. `payload migrate` would replay all 24 and fail. Apply hand-written SQL via `scripts/apply-locale-migration.ts` (`--target`, `--preflight`, `--verify`, `--dry-run`, `--rollback`).
- `push` is off unless `PAYLOAD_DB_PUSH=true`. **No `pg_dump` on this box** — that script's JSON snapshot is the backup.
- **Localizing a field MOVES its column** into `<table>_locales` → needs a migration + backfill or the data is orphaned. Collections/globals: `_parent_id integer`. Array fields: `_parent_id varchar`. Locale enum type is **`_locales`** (`en`,`ar`), not `enum__locales`. Locale tables carry `_parent_id_fk … ON DELETE CASCADE` + a unique index on `(_locale, _parent_id)`.
- Localizing a `required`/`useAsTitle` field stops the parent column being written — relax `NOT NULL` in the same migration.
- **`localized: true` + `required: true` forces the value into every locale.** Payload validates per-locale, so an `ar` write omitting it fails `This field is required` — you cannot translate a sibling field without re-supplying it. Localizing **identity** data (`name`, `phone`, URLs) is therefore a trap: it doubles maintenance and blocks unrelated translations.
- **Extending an existing `_locales` table: never synthesise a locale row.** `ADD COLUMN IF NOT EXISTS` guards the column, not the table, and an `INSERT` listing only the new columns fails when the table has another `NOT NULL` column. `UPDATE` existing rows, and count the orphans.
- **`payload migrate:create` is unusable here** — it diffs the whole DB and blocks on interactive enum-rename prompts. Get the authoritative shape by booting Payload against a **scratch DB** with `PAYLOAD_DB_PUSH=true`, then diff.
- `readMigrationFiles` scans the directory alphabetically and skips `index.ts`, so a new migration needs **no** registration — but `up`/`down` must be **named exports** (no `default`).

## Environment gotchas
- Dev server: `npm run dev` → **localhost:3000**. **It dies when the shell call returns** — start with `run_in_background: true`, not `nohup … &`.
- **A transparent proxy is exported via `HTTP_PROXY`/`HTTPS_PROXY`** — it rewrites localhost and injects `Refresh: 0;url=…`, turning `GET /` → 307 `/en` into a loop. `curl` needs `--noproxy '*'`; Node's global `fetch` ignores those vars, so prefer `fetch` in scripts.
- Turbopack compiles routes on demand — a cold route takes 30–60 s. `npm run build` ≈ 5–6 min; a killed build leaves `.next/lock`.

## Verification gates
- `npx tsc --noEmit` — the fast gate. `npx eslint <files>` — **1 pre-existing error at `ProfileForm.tsx:47`**; the rest are warnings (`no-explicit-any` is normal in scripts).
- `npx tsx scripts/audit-localized-flags.ts [--triage]` — the **inverse** gate: text fields lacking `localized: true`, bucketed SECRET / MACHINE / IDENTITY / ADMIN-ONLY / TRANSLATABLE. Awaits the config (the default export is a **Promise** — `.collections` off it is `undefined` → silent "0 findings") and exits 2 rather than report a false pass.
- `node scripts/verify-admin-i18n-keys.cjs` — every `t('…')` call site resolves in both locales, en/ar parity, no `admin.*` key in the Payload catalog. Namespaced keys ALWAYS carry their namespace (`t('groups.overview')` under `dashboard`).
- `npx tsx scripts/verify-collection-labels.ts` — admin label coverage (see below).
- `npx tsx scripts/verify-locale-parity.ts` — **data** coverage per localized path. Scope is **derived** (28 collections + 2 globals), not hardcoded; `--collection=`/`--global=` narrow it.
- `node scripts/verify-detail-render.cjs` — rendered chrome; needs a running server (`BASE_URL`).
- **A coverage gate that reads through a locale fallback cannot detect a missing translation.** `fallbackLocale` defaults to the config fallback (`en`), so `locale: 'ar'` returns the English values when no `ar` row exists — a gate counting non-empty strings then reports `ar 7/7` for a table holding **7 `en` rows and 0 `ar` rows**. Measured here; it faked a project-wide "PASS". **Whenever a check compares locale A against locale B, disable the fallback first — otherwise A is compared against itself.**
- **When grepping fetched HTML for leaked copy, strip `<script>…</script>` first** — next-intl serialises the catalog into the RSC payload, so a *key* like `factProjectTypeResidential` fakes a leak that isn't in the DOM.
- **No `tests/` directory**; `docs/i18n-hardcoded-audit.md` is stale (cites 6 scripts, 5 missing; its "RESOLVED" covered `src/collections/` only).

## Conventions
- **Frontend validation is JS-driven**: forms set `noValidate` + `useInlineForm` (`src/lib/useInlineForm.tsx`) + Zod (`src/lib/schemas.ts`). Never rely on native `required`/`type="email"` — it runs first and swallows the styled errors. Zod messages are localised via an optional `ValidationT` (`src/lib/validation.ts`).
- **Enum vocabulary**: `viewType`, `orientation`, `constructionStatus`, `projectType`, `ownershipType`, `pricePeriod`, `listingCategory` are locale-independent slugs. Never render a slug, never `slug.replace(/_/g, ' ')` — use `enumLabel()`/`enumLabels()` (`src/lib/enumLabels.ts`) with the `enums` namespace.
- **ICU plural gotcha**: English copy in `messages/*.json` must avoid ASCII `'` — MessageFormat treats it as a quoting char. Use `’` (U+2019).
- **Line endings differ per file — sniff, never assume.** `messages/*.json` are **LF**; `src/i18n/collections.{en,ar}.json` and `scripts/*.ts` are **CRLF**. Re-`JSON.parse` after any text-level edit. `messages/{en,ar}.json` is what next-intl loads; `src/i18n/messages.{en,ar}.json` is a flat legacy file for auth/rbac/profile only.
- Client components need `useTranslations`; server components `getTranslations`.
- **Admin labels are wired at config time, not via `t()`.** Each collection does `import { collections as labels } from '@/i18n'` and sets `label: labels['<slug>'].fields.<name>` / `.descriptions.<path>` / `.options['<field>']['<value>']` / `.tabs.<key>` / `.group` / `.labels.singular|plural`. `unflattenCollections()` turns the flat catalogue into `{en, ar}` objects so Payload's `getTranslation()` picks the locale server-side; both accessor spellings are in use. **A missing entry yields `undefined`, not an error** — Payload then auto-labels from the field name, so the gap looks like ordinary English.
- **Image-only uploads**: `filterOptions: imageOnlyFilterOptions` + `validate: validateImageOnly`; `applyImageOnlyUploadGuards()` in `src/payload.config.ts` injects the client guard (throws at boot if it matches 0 fields). That post-sanitize step is the hook for cross-cutting field tweaks. Smoke-test wiring with `npm run generate:importmap`.

## Payload admin i18n — the client-filter trap
- **Custom keys in the Payload catalog NEVER reach the browser.** For `context: 'client'`, `getTranslationsByContext()` runs `filterKeys()` against `clientTranslationKeys` — a hardcoded whitelist of *Payload's own* keys. Measured: merged 1491 → 11 surviving → custom `collections.*` surviving **0**. A client `t('admin.logout.label')` renders the literal key. `context` is `'api' | 'client'` (no `'server'`); the non-client branch is unfiltered.
- `collections.*` works because it resolves **server-side** into `{en, ar}` objects and reaches the UI via `getTranslation()` — never a client `t()`.
- **Admin *client* components therefore carry their own table**: `ADMIN_LABELS` + `useAdminT()` in `src/lib/adminI18n.ts`, reading `useTranslation().i18n.language`. Same pattern as `INSIGHT_LABELS` (`src/lib/admin/insights.ts`). Two parallel mechanisms — consolidation is an open cleanup.
- **Payload `t()` semantics**: the key is split on **`:`**, not `.`, then looked up as a literal flat key. Interpolation is **`{{var}}`**, not ICU. Plurals use `_zero`/`_one`/… suffixes driven by `{ count }`.
- **`getTranslation(label, i18n)` takes the i18n OBJECT, not a language string.** Passing `'ar'` returns the **English** value — a convincing false alarm. Verified: `{language:'ar'}` → `"الاسم"`. So an `{en, ar}` label needs **no** entry in Payload's i18n table.

## Admin label coverage — 0 actionable gaps, 667 accepted
**The `undefined` check does NOT work.** Sanitisation fills a plain-string label humanised from the field name *before* the config is readable (`ai-usage.user` → `"User"`). The real signal is **a label that is a plain `string` rather than an `{en, ar}` object**. Non-gaps: `type: 'ui'` and `admin.hidden: true` fields.

**Accepted (667), confirmed by the owner:** the `site-settings` currency picker **652** (built from `src/data/currencies.ts` — a data catalogue; **never translate it**), `plugin-ai-instructions` **7** (third-party; **never translate the plugin**), Payload internals **8**. Encoded as `ACCEPTED_SCOPES`/`ACCEPTED_PATH` in `scripts/verify-collection-labels.ts` — **never widen without the owner's decision.** The other 81 were fixed by `applyCatalogLabels()`, a post-sanitize hook in `src/payload.config.ts` (catalogue written by `scripts/add-admin-labels.ts`; 1424 → 1505 keys).

**Key conventions are NOT self-consistent** — try candidates: `fields.*` path-based but **leaf-based** for older keys; `descriptions.*` path-based without array markers; `options.*` value-based except `site-settings` (**index-based**, kebab-cased throughout).

**`Part A PASS` (every accessor resolves) is NOT coverage** — it only proves the accessors that *exist* are valid; never-wired fields are invisible. Always filter by "does the owning source file actually declare this field".
