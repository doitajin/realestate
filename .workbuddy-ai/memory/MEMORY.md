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
`tsc --noEmit` scoped to `src`/`scripts` (bare `npm run typecheck` is red) · `npm run test:unit` · `audit-localized-flags` · `verify-admin-i18n-keys` · `verify-collection-labels` · `verify-locale-parity` · `verify-detail-render` · `verify-ai-key-invariants` · `verify-notifications` (needs dev server) · `verify-localized-integrity --fix`.

## Open
- Enum slugs leak into template tokens (`{{enquiryType}}` → `general` in the Arabic body) — needs per-locale `templateData` + enum labels readable by `t()`.
- `tests/int/reviews.int.spec.ts` times out → `afterAll` never runs → leaks `it-rev-*` rows.

## Conventions
- Validation is JS-driven (`noValidate` + `useInlineForm` + Zod, `src/lib/schemas.ts`).
- Enums (`viewType`, `orientation`, `constructionStatus`, `projectType`, `ownershipType`, `pricePeriod`, `listingCategory`) are locale-independent slugs — use `enumLabel()`/`enumLabels()`.
- `messages/*.json`: `’` not ASCII `'` (MessageFormat), LF; `src/i18n/collections.*.json` + `scripts/*.ts` CRLF. `messages/{en,ar}.json` is what next-intl loads; `src/i18n/messages.*.json` is legacy.
- Admin labels wire at config time (`labels['<slug>'].fields.<name>` / `.descriptions.<path>` / `.options['<f>']['<v>']` / `.tabs.<key>`); a missing entry is `undefined`, not an error. Custom keys never reach the browser → `ADMIN_LABELS` + `useAdminT()`.
