# Project memory — realestate (Payload 3.88 + Next 16 + Postgres)

Durable rules only; narrative → daily logs; i18n-audit methodology → `i18n-coverage-audit` skill.

## Hard rules
- Never run `git` unless asked. Never delete/reorganise `.workbuddy-ai/`.
- Never parallel-`Edit` one file — the stale-read race drops changes. One at a time, or `Write`.
- No English string as a prop default (ships English onto `/ar`). No `*/` inside a JSDoc block.
- **Break-test every gate that passes** — `verify-admin-i18n-keys.cjs` knew only some spellings, skipped 573/1208 sites, still printed PASS.
- **One bug has many shapes** — enumerate before closing the class (`{en,ar}` objects *and* `req.locale === 'ar' ? … : …` ternaries).
- **Two `export default` in one file = botched edit** — count `export default` / `case '`.
- **A display filter is not an access boundary** — check the *field*'s `access` (`customFieldValues` leaked via `GET /api/properties`).
- **A `json` field cannot enforce anything inside itself** — per-key `required`/`defaultValue`/`validationRules` are inert; enforce in `beforeValidate`.
- **Redaction must exempt writers** — the admin editor round-trips what it was handed.
- **Anything changing *who is signed in* must `hardNavigate()`** (`src/lib/sessionNav.ts`), never `router.push()`+`refresh()`. Reproduce auth bugs in a browser.
- **A secret is correct only if you can name its single decrypt site** (`decryptSecret()` had 0). `AI_KEY_MASK` illegal on write *and* read; defined once in `src/lib/ai/crypto.ts`.
- **A `localized` field handed `{en,ar}` is JSON-stringified into the default locale row** — no locale split. Write per-locale (`locale:` on create/update); `localized + required` is enforced per locale row, so every extra-locale write must resend it — and a best-effort `try/catch` swallows that error silently. Reference: `lib/notify.ts` (`LocalizedText` + `toLocaleMap`); bilingual copy via `tBoth()` from `@/i18n`. **Read side:** the row then holds a *string*, so every reader that only special-cased objects (`typeof x === 'string' ? x : x?.en`) handed raw JSON to the UI. Unwrap with `parseLocalizedJson()` / `localizedText()` from `src/i18n/localized.ts` — never re-implement the idiom. `localizedText` collapses to `en` (prompts, search payloads); `pickLocalized` honours the reader's locale. Rich text nests the map *around* the state: `{"en":{"root":…}}`.
- **A count is not a sequence** — `generateReference(prefix, count+1)` re-issues a taken number after any gap (deleted row, failed insert, import) → unique violation → 500 on the public lead form. Use `nextReferenceSequence()` (`lib/format.ts`); still read-then-write, so simultaneous creates can collide (needs a `nextval`).
- **A localized field is not a translation table** — resolve it *per locale*, never once-and-copy (`resolveTemplate()` took no `locale`, so the `en` body was duplicated into every locale row). Cache keys must include the locale.
- **`substituteTokens` leaves an unresolved `{{token}}` verbatim** — an empty `templateData` value ships the raw placeholder (`{{customerName}}` reached a real agent). Use `localizedValueFor(v, locale)`, not `localizedValue()` (collapses `{en,ar}` to en); use `tBothLocalized()` when a placeholder is itself localized.
- **Notification links are locale-prefixed centrally in `notifyUser`** — pass a locale-less path; a bare `/dashboard/agent` 307-redirects to `/en/dashboard/agent`. `notifications.link` is a single field → follows the recipient's `preferredLanguage`.
- **A unit test can encode the bug** — `tests/unit/propertyHooks.test.ts` asserted "reference derived from the collection count". Grep the tests for the old contract when you change one.

## Database (PUSH-managed dev DB)
- DB `realestate_fresh`. `payload_migrations` holds one `dev`/batch `-1` row → `payload migrate` replays all 24 and fails; apply SQL with `scripts/apply-locale-migration.ts` (`--target --preflight --verify --dry-run --rollback`). Push only when `PAYLOAD_DB_PUSH=true`. Snapshots → `.workbuddy-ai/backups/<label>/<table>.json`; no `pg_dump`.
- `payload migrate:create` unusable — take shapes from a scratch DB with `PAYLOAD_DB_PUSH=true`. Migrations need no registration; `up`/`down` named exports.
- **A `select` field is a Postgres ENUM** — cannot hold discovered values; use `text`.
- **Localizing a field MOVES its column** to `<table>_locales` (`_parent_id`: int for collections/globals, varchar for arrays) → migrate + backfill. Never synthesise a locale row (`ADD COLUMN IF NOT EXISTS` guards the column, not the table). `localized + required` forces the value into every locale.
- `src/payload-generated-schema.ts` is not imported at runtime; regenerate with `npx payload generate:db-schema`.

## Gates
`tsc --noEmit` scoped to `src`/`scripts` (`tests/int/*` carries 16 pre-existing errors → bare `npm run typecheck` is red) · `eslint <files>` (1 pre-existing `ProfileForm.tsx:47`) · `npm run test:unit` · `audit-localized-flags.ts` (await the config Promise) · `verify-admin-i18n-keys.cjs` · `verify-collection-labels.ts` · `verify-locale-parity.ts` (~20 pre-existing CMS content gaps) · `verify-detail-render.cjs` (`BASE_URL`) · `verify-ai-key-invariants.ts --round-trip` · `verify-notifications.ts` (58 checks: every trigger path, `notifyUser` contract, consume APIs; asserts no JSON-blob rows, no unresolved `{{token}}`, per-locale links/templates; needs the dev server, self-cleans) · `verify-localized-integrity.ts` (scans every column of every non-`payload_*` table, text **and** json/jsonb, for locale-map values written as objects; `--fix` repairs after backing up to `.workbuddy-ai/backups/`; exit 1 on findings). Add keys via `scripts/add-message-keys.ts` / `add-admin-labels.ts` — they write `messages/{en,ar}.json`, **not** the legacy `src/i18n/messages.*.json` that `t()` reads, so notification keys are hand-edited. `docs/i18n-hardcoded-audit.md` is stale.

**Still open:** enum slugs leak into template tokens (`{{enquiryType}}` → `general` inside the Arabic body); needs per-locale `templateData` **and** enum labels reachable from the legacy catalogue (`ENUM_GROUPS` lives in `messages/*.json` under `enums`, unreadable by `t()`). · **`tests/int/reviews.int.spec.ts` times out** (3/5 tests at 60s, file ~385s) so its `afterAll` never completes and leaks `it-rev-*` rows into the dev DB — pre-existing, not slow queries (21 MB DB, deletes take 1.5s); suspect real AI/Qdrant network calls, since `tests/int/helpers/test-env.ts` disables SMTP/WhatsApp/SMS but not AI. After any int run, check for leftovers.

## Conventions
- Validation is JS-driven (`noValidate` + `useInlineForm` + Zod, `src/lib/schemas.ts`).
- **Enums** (`viewType`, `orientation`, `constructionStatus`, `projectType`, `ownershipType`, `pricePeriod`, `listingCategory`) are locale-independent slugs — use `enumLabel()`/`enumLabels()` + `enums`.
- English copy in `messages/*.json` avoids ASCII `'` (MessageFormat) — use `’`. **Line endings**: `messages/*.json` LF; `src/i18n/collections.*.json` + `scripts/*.ts` CRLF.
- `messages/{en,ar}.json` is what next-intl loads; `src/i18n/messages.*.json` is legacy (auth, rbac, profile). Client `useTranslations`, server `getTranslations`.
- **Admin labels wire at config time**: `labels['<slug>'].fields.<name>` / `.descriptions.<path>` / `.options['<f>']['<v>']` / `.tabs.<key>` / `.group` / `.labels.singular|plural`. A missing entry is `undefined`, not an error — `Part A PASS` is NOT coverage.
- Bilingual copy: admin labels → `collections.*`; admin client chrome → `ADMIN_LABELS`/`INSIGHT_LABELS`; server validation → `pickLocalized()` + local table; frontend → `useTranslations`.
- Image-only uploads: `imageOnlyFilterOptions` + `validateImageOnly`; `applyImageOnlyUploadGuards()` throws at boot on 0 matches.

## Payload admin i18n traps
- **Custom keys never reach the browser** (`context: 'client'` filters against Payload's whitelist) → `ADMIN_LABELS` + `useAdminT()` (`src/lib/adminI18n.ts`), `INSIGHT_LABELS`. AR half typed `Record<keyof typeof EN, string>` → a missing translation is a compile error. Admin language = `useTranslation().i18n.language` — feed it to `getLocalized()` **and** every REST fetch's `locale=`.
- Payload `t()` splits on `:`, interpolates `{{var}}`, plurals `_zero`/`_one`. `getTranslation(label, i18n)` takes the i18n OBJECT — passing `'ar'` returns English.
- Label coverage: 0 actionable gaps, 675 accepted in `ACCEPTED_SCOPES`/`ACCEPTED_PATH`. The `undefined` check does NOT work; the real signal is **a plain `string` instead of `{en,ar}`**.
