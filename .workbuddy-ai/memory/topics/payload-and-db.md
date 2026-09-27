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
- **Connection pool (`src/lib/dbPool.ts`).** The Aiven instance reports `max_connections = 20`, shared with `management-agent`, `pg_cron`, the failover worker *and every app replica*. A per-process pool at 20 claims the whole DB; once full, `pg-pool` rejects the next checkout with `Error('timeout exceeded when trying to connect')` (`connectionTimeoutMillis`, not the DB error), which a route `catch` turns into a bare **500** on whichever endpoint was serving. Precedence: `DB_POOL_MAX` → `(DB_POOL_TOTAL_CONNECTIONS − 4) / DB_INSTANCE_COUNT` → `8`. **Sizing is per process** — add a replica, raise `DB_INSTANCE_COUNT`. A saturated pool looks like an endpoint bug, so check capacity before "fixing" an isolated 500. Pinned by `tests/unit/dbPool.test.ts`; `docs/reference/09` §17.2.
- To read the live instance: connect with `pg` from the project root (a temp `.mjs` importing `pg` fails from `/tmp` — module resolution) and query `pg_settings`/`pg_stat_activity`.

## Relationships
- **`payload.find` returns a relationship POPULATED (an object), not a bare id.** Comparing the raw value to a numeric id is *always* true — `row.category !== categoryId` silently re-writes every row on every run (seed non-idempotence). Normalize with `relationshipId()` (`src/lib/documentAccess.ts`), which handles both `3` and `{id:3}`.
- Corollary: a relationship field is only useful downstream if the DTO copies it. `toPublicProperty` allow-lists via `namedEntity`, so adding a relation to a collection config does **nothing** for the frontend until `publicDto.ts` is changed too. Grep for the DTO when a field "isn't showing".

## Seed scripts (`scripts/seed-all.ts`)
- **Create-only by default.** `if (!existing.docs[0]) { create }` — a row created before a new field/relation existed never gets it. Backfill branches are required, not optional.
- Mapping tables typed `Record<string, { name; category }>` whose values are **plain strings** compile fine and resolve to `undefined` at runtime (`map[s]?.category` on a string). Type them `Record<string, string>` and look up `[map[s]]?.id`.
- `featureMapping` historically pointed at *amenity* category slugs (`recreation`, `outdoor`, `services`) — the category namespaces are separate; a cross-namespace slug is a silent no-op.
- Ordering trap: `tsx` prints the summary block out of order relative to section logs, so a script can look like it skipped its middle. **Instrument the suspicious line** before theorising about control flow.

## Known leaking test rows
- `tests/int/reviews.int.spec.ts` times out → `afterAll` never runs → leaks `it-rev-*` rows. Open.
