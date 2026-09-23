# Payload CMS — `localized` fields and the database

## `localized` fields
- Handing `{en,ar}` to one JSON-stringifies it into the default-locale row (no split). Write per locale (`locale:` on create/update); `localized + required` is enforced per locale row, so resend it on every extra-locale write.
- Read side the row holds a *string*: unwrap with `parseLocalizedJson()`/`localizedText()` (`src/i18n/localized.ts`). `localizedText` collapses to `en`; `pickLocalized` honours the locale. Rich text nests the map *around* the state.
- Not a translation table — resolve per locale; cache keys include the locale.
- `substituteTokens` ships an unresolved `{{token}}` verbatim — use `localizedValueFor(v, locale)`, not `localizedValue()`.
- Notification links are locale-prefixed centrally in `notifyUser` — pass a locale-less path. Bilingual copy via `tBoth()` from `@/i18n`.
- **Enum slugs leak into template tokens** (`{{enquiryType}}` → `general` in the Arabic body) — needs per-locale `templateData` + enum labels readable by `t()`. Open.

## Database
- DB `realestate_fresh` (PUSH-managed). `payload_migrations` has one `dev`/batch `-1` row → `payload migrate` replays all 24 and fails; apply SQL with `scripts/apply-locale-migration.ts`. Push only when `PAYLOAD_DB_PUSH=true`. Snapshots → `.workbuddy-ai/backups/<label>/`.
- `payload migrate:create` unusable — take shapes from a scratch DB with `PAYLOAD_DB_PUSH=true`.
- A `select` field is a Postgres ENUM — cannot hold discovered values; use `text`.
- Localizing a field MOVES its column to `<table>_locales` → migrate + backfill.
- psql/pg_dump/pg_restore: `C:\Program Files\PostgreSQL\18\bin`. **Node `pg` ≠ libpq**: `sslmode=require` is read as `verify-full` and fails on Aiven's self-signed Project CA — append `uselibpqcompat=true`.

## Known leaking test rows
- `tests/int/reviews.int.spec.ts` times out → `afterAll` never runs → leaks `it-rev-*` rows. Open.
