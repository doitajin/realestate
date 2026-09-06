# Database migration tracking state — 2026-09-06

## What changed today

1. **Orphan-column drop migration applied (Task 2).**
   `src/migrations/20260903_230000.ts` drops the 16 pre-i18n flat columns and the 4
   `*_locales.meta_image_id` leftovers. The backfill (migration `20260903_223000`)
   was first verified with `scripts/verify-backfill.mjs` — **0 mismatches, safe to
   drop**. A fresh backup was taken before dropping:
   `backups/realestate-2026-09-06-pre-orphan-drop.dump`.
   Result re-audited: **all 48 orphan columns gone, 84/84 config tables in sync**
   (the 1 remaining "extra columns" finding is unrelated — see below).

2. **Migration tracking baselined (Task 3).**
   All 14 real migrations are now recorded in `payload_migrations` with
   `batch = 1`. `payload migrate:status` reports **Ran: Yes** for every file.
   ⚠️ Payload's `getMigrations()` *excludes* rows with `batch = -1`, so the earlier
   `-1` convention was invisible to `migrate:status` — use a positive batch.

3. **Dashboard locale handling fixed (Task 4).**
   `getLead()` and its three sub-queries now pass `locale` so Arabic agents see
   Arabic content instead of falling back to English. Same fix applied to
   `dashboard/customer/viewings/[id]` and the admin users/audit-logs queries.
   `agent/notifications` and `customer/saved-searches` already passed `locale`.

## Bug found during fresh-DB verification (and fixed)

Replaying the whole chain on a throwaway database (`payload migrate` against a
fresh DB) surfaced two genuine bugs that would break a fresh install:

- `src/migrations/20260901_140000.ts` bound parameters (`$1`/`$2`) **inside a
  `DO $$ ... $$` block**, which Postgres rejects
  (`bind message supplies 2 parameters, but prepared statement "" requires 0`).
  Rewritten to inline the table/constraint names via `sql.raw`.
- `src/migrations/20260903_210000.ts` tried `ALTER TABLE "users_texts"` but the
  table is never created by any migration. `up()` now creates `users_texts`
  (matching Payload's hasMany-text shape) before adding the `locale` column.

## Known limitation: the chain still can't build a fresh DB from scratch

After the two fixes, `payload migrate` on an empty database still fails at
`20260903_223000.ts` (`relation "public.saved_searches" does not exist`). Root
cause: **the only real baseline snapshot, `20260816_215946`, is stale** — 52 of the
84 config tables were added *after* it (via `PAYLOAD_DB_PUSH`, which is now off).
No migration creates them, so `migrate` runs out of tables.

`migrate:status` is green on the live DB (everything was applied by push), but a
from-zero `migrate` is not yet possible.

### Recommended remediation (not done — needs interactive input)
Regenerate a current baseline snapshot:

```
npx payload migrate:create 20260906_XXXX
```

This diffs the live config against `20260816_215946.json` and emits one migration
with all the missing tables/columns. It currently blocks on an **interactive enum
rename prompt** (`enum_users_data_scope` vs `enum_properties_currency` /
`enum_properties_condition` / `enum_properties_completion_status`) — answer it, then
the fresh-DB chain will complete. The live DB is unaffected in the meantime.

## Unrelated finding: stale `site_settings` theme columns

`audit-db-schema.ts` flags 8 extra columns on `site_settings`
(`theme_depth`, `theme_noise`, `theme_border_width`, `theme_radius_card`,
`theme_radius_field`, `theme_radius_selector`, `theme_size_field`,
`theme_size_selector`). These are leftovers from theme fields removed from
`src/globals/SiteSettings.ts`. **Not dropped** — unlike the i18n orphans, these
columns still hold real data (1 non-null row each), so dropping requires a
deliberate decision + backup, separate from Task 2.

## Reusable helpers added
- `scripts/apply-migration.ts` — apply one or more migrations by name
  (optionally `--record-only`). Always uses a positive batch. Same run-directly
  trick Payload's own `migrate()` uses (`up({ db: payload.db.drizzle, ... })`).
- `scripts/audit-locale.mjs` — reports `payload.find/findByID` calls in a route
  tree that omit `locale`, to catch English-only fallback regressions.
