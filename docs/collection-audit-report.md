# Payload CMS Collection Audit

**Date:** 2026-09-03 · **Payload:** 3.88.0 · **DB:** `postgres://127.0.0.1:5432/realestate`

---

## Executive summary

| Area | Status |
|---|---|
| Collection registration (file → import → array → slug) | ✅ **Clean — 28/28** |
| Runtime loading | ❌ **11 of 33 collections fail** |
| Field definitions vs DB schema | ❌ 11 missing tables/columns, 16 tables with orphans |
| Localization | ❌ 11 collections have localized fields with no DB home |

**Registration is not the problem.** Every collection file exists, is imported, is in
the config array, and has the correct slug. `collections/developers` is registered
correctly — it fails for a different reason: its `website` field is `localized: true`
but `developers_locales.website` does not exist in the database.

The single root cause behind all 11 failures is the same: **fields were switched to
`localized: true` in code, but no migration was ever run.**

---

## ✅ Resolution — applied 2026-09-03

All 11 collections are fixed. Verified end-to-end:

```
=== VERIFY: every collection loads ===
  33/33 OK
=== DONE — 33/33 collections load, 0 backfill mismatch(es) ===

Expected tables 85 · Live tables 85
Missing tables 0  · Missing columns 0
```

**What was done**

1. **Backup** → `backups/realestate-2026-09-03-pre-i18n.dump` (`pg_dump -Fc`, 405 KB)
2. **Migration** → `src/migrations/20260903_223000.ts`
   - created the 9 missing `*_locales` tables (with FK + unique index on
     `(_locale, _parent_id)`, mirroring `20260903_204500.ts`)
   - added `agents_locales.name` / `.phone` and `developers_locales.website`
   - backfilled every localized value from the pre-i18n flat columns
   - recorded in `payload_migrations`
3. **Verified** — 13/13 backfill counts matched expected exactly:

```
agents_locales.name 9/9 · .phone 9/9 · developers_locales.website 3/3
enquiries_locales.message 4/4 · notifications_locales.message 16/16
agent_applications_locales.full_name 6/6 · lead_activities.summary 2/2
follow_ups.title 1/1 · saved_searches.name 1/1 · media_locales.alt 4/4
```

4. **Typecheck** — `npx tsc --noEmit` exit 0, zero errors

**Design decisions**

- **Additive only — no `DROP COLUMN` anywhere.** The 16 orphaned flat columns are
  intentionally still in place. They hold the original data and are the safety net
  until the backfill is eyeballed in the admin UI.
- **Fully idempotent.** `IF NOT EXISTS` / `WHERE NOT EXISTS` throughout, so it is
  safe to re-run and safe on a fresh database.
- **`INSERT … SELECT`, not empty-row-then-update.** Four locale columns are
  `NOT NULL` (`enquiries.message`, `agent_applications.full_name`,
  `saved_searches.name`, `lead_activities.summary`), so values must be present on
  the first write. A pre-flight check aborts if any required value is NULL.
- **DDL generated from the Drizzle schema**, not hand-written
  (`scripts/gen-locale-ddl.ts` reads `col.getSQLType()` / `col.notNull`), so column
  types match Payload's expectations exactly.

**Why `payload migrate` was not used**

`payload_migrations` contains only the `dev` row, so the 8 real migrations sitting in
`src/migrations/` are all recorded as pending. Replaying them against a schema that
already exists would fail. Instead `scripts/apply-i18n-migration.ts` invokes this one
migration's `up()` directly and records it.

**Remaining follow-ups (deliberately deferred)**

1. Verify the backfilled values in the admin UI, then drop the orphaned flat columns
   in a **separate** migration.
2. Reconcile migration tracking — 8 migrations on disk are unrecorded. Decide whether
   to baseline `payload_migrations` or keep using push mode.
3. `dashboard/agent/leads/[id]` renders localized fields via a `getLead()` helper
   that does not take a locale; Arabic viewers get English. Also worth adding
   `pickLocalized()` to `agent/notifications` and `customer/saved-searches`.
4. The 4 `*_locales.meta_image_id` columns are SEO leftovers with 0 rows of data —
   safe to drop whenever.

---

## Part 1 — Registration: all clear

All 28 collection files pass every registration check.

| Collection file | Import | In array | Slug | Runtime |
|---|---|---|---|---|
| AgentApplications | ✅ | ✅ | `agent-applications` | ✅ |
| AgentAvailability | ✅ | ✅ | `agent-availability` | ✅ |
| Agents | ✅ | ✅ | `agents` | ✅ |
| Amenities | ✅ | ✅ | `amenities` | ✅ |
| AmenityCategories | ✅ | ✅ | `amenity-categories` | ✅ |
| AuditLogs | ✅ | ✅ | `audit-logs` | ✅ |
| Developers | ✅ | ✅ | `developers` | ✅ |
| DocumentTypes | ✅ | ✅ | `document-types` | ✅ |
| Enquiries | ✅ | ✅ | `enquiries` | ✅ |
| Favorites | ✅ | ✅ | `favorites` | ✅ |
| FeatureCategories | ✅ | ✅ | `feature-categories` | ✅ |
| FeatureFlags | ✅ | ✅ | `feature-flags` | ✅ |
| Features | ✅ | ✅ | `features` | ✅ |
| FollowUps | ✅ | ✅ | `follow-ups` | ✅ |
| LeadActivities | ✅ | ✅ | `lead-activities` | ✅ |
| Locations | ✅ | ✅ | `locations` | ✅ |
| Media | ✅ | ✅ | `media` | ✅ |
| NotificationTemplates | ✅ | ✅ | `notification-templates` | ✅ |
| Notifications | ✅ | ✅ | `notifications` | ✅ |
| Projects | ✅ | ✅ | `projects` | ✅ |
| Properties | ✅ | ✅ | `properties` | ✅ |
| PropertyCustomFields | ✅ | ✅ | `property-custom-fields` | ✅ |
| PropertySubtypes | ✅ | ✅ | `property-subtypes` | ✅ |
| PropertyTypes | ✅ | ✅ | `property-types` | ✅ |
| SavedSearches | ✅ | ✅ | `saved-searches` | ✅ |
| Users | ✅ | ✅ | `users` | ✅ |
| Utilities | ✅ | ✅ | `utilities` | ✅ |
| ViewingRequests | ✅ | ✅ | `viewing-requests` | ✅ |

**Notes**

- 28 files → 33 registered collections. The extra 5 are Payload internals plus
  `plugin-ai-instructions` (injected by `@ai-stack/payloadcms`). Both expected.
- No duplicate slugs, no orphan files, no config-path mismatches.

---

## Part 2 — Root cause

`payload_migrations` contains **exactly one row: `dev`**. That is the marker Payload
writes for `push` mode, not a real migration. The schema has been kept in sync by
`PAYLOAD_DB_PUSH=true` at some point; that flag is now `false` in `.env`.

When the i18n rollout set `localized: true` on a batch of fields, Payload's expected
schema changed — localized values move from a flat column on the parent table into a
`<collection>_locales` row. Because push was off and no migration was created, the
database never changed. Payload now issues `SELECT … FROM x_locales` against a table
that does not exist.

```
Failed query: select "enquiries"."id", "enquiries"."guest_email", … 
  → relation "enquiries_locales" does not exist
```

---

## Part 3 — Issue register

### 3.1 Missing locale tables (9) — collections completely unreadable

| # | Collection | Missing table | Localized fields with no home |
|---|---|---|---|
| 1 | `agent-applications` | `agent_applications_locales` | fullName, phone, agency, location, bio, reviewNotes |
| 2 | `agent-availability` | `agent_availability_locales` | timezone, startTime, endTime |
| 3 | `enquiries` | `enquiries_locales` | guestName, guestPhone, message, internalNotes |
| 4 | `feature-flags` | `feature_flags_locales` | label, description |
| 5 | `follow-ups` | `follow_ups_locales` | title, notes, dueTime |
| 6 | `lead-activities` | `lead_activities_locales` | summary, notes, nextAction |
| 7 | `notifications` | `notifications_locales` | message |
| 8 | `saved-searches` | `saved_searches_locales` | name, propertyType, location |
| 9 | `viewing-requests` | `viewing_requests_locales` | customerNotes, nextAction, customerFeedback, internalNotes |

**Severity:** critical. Every read and write throws.

### 3.2 Missing locale columns (3) — collections completely unreadable

| # | Collection | Field | Missing column | Parent table | Rows with data |
|---|---|---|---|---|---|
| 10 | `agents` | `name` (localized, required) | `agents_locales.name` | `agents` | **9** |
| 11 | `agents` | `phone` (localized) | `agents_locales.phone` | `agents` | **9** |
| 12 | `developers` | `website` (localized) | `developers_locales.website` | `developers` | **3** |

**This is the `collections/developers` failure you asked about.** The collection is
registered and imported correctly; `payload.config.ts` line 43 imports it and it sits
in the collections array. It fails purely because `Developers.ts:69` declares
`website` as `localized: true` while `developers_locales.website` was never created.

### 3.3 Orphaned flat columns — data at risk

These pre-i18n columns still exist in the DB. Payload no longer reads them, and they
currently hold **the only copy of this data**.

| Collection | Orphaned columns | Rows holding data |
|---|---|---|
| `agents` | name, phone | 9, 9 |
| `developers` | website | 3 |
| `enquiries` | message, guest_name, guest_phone, internal_notes | 4, 1, 1, 0 |
| `notifications` | message | **16** |
| `follow_ups` | title, notes, due_time | 1, 0, 0 |
| `lead_activities` | summary, notes, next_action | 2, 1, 0 |
| `saved_searches` | name, location, property_type | 1, 0, 0 |
| `viewing_requests` | customer_notes, customer_feedback, internal_notes, next_action | 1, 0, 0, 0 |
| `agent_applications` | full_name, phone, bio, agency, location, review_notes | 6 each |
| `agent_availability` | start_time, end_time, timezone | 1 each |
| `feature_flags` | label, description | 1, 0 |
| `media` | alt, caption | 4, 0 |

⚠️ **A generated migration will very likely emit `DROP COLUMN` for all of these.
Running it before backfilling destroys this data permanently.**

### 3.4 Orphaned columns with no data — safe to drop

| Table | Column | Rows with data | Assessment |
|---|---|---|---|
| `properties_locales` | `meta_image_id` | **0** | SEO-plugin leftover — safe |
| `projects_locales` | `meta_image_id` | **0** | safe |
| `developers_locales` | `meta_image_id` | **0** | safe |
| `locations_locales` | `meta_image_id` | **0** | safe |
| `media_locales` | alt, caption | 4 (already migrated) | no action needed |

The `meta_image_id` orphans come from the SEO plugin: `meta.image` used to be
localized and no longer is. All four columns are entirely NULL, so nothing is lost.

### 3.5 Locale row coverage gaps

Two collections have fewer `en` locale rows than parent rows. After the columns are
created, these parents would read back empty localized values:

| Collection | Parent rows | `en` locale rows | Gap |
|---|---|---|---|
| `agents` | 9 | 7 | **2** |
| `developers` | 4 | 3 | **1** |
| `media` | 38 | 4 | 34 (expected — only 4 rows ever had localized alt) |

`properties` (16/16) and `projects` (3/3) are complete.

---

## Part 4 — Fix

Ready-to-use backfill SQL: **`scripts/i18n-locales-backfill.sql`**

### Step 1 — Back up

```bash
pg_dump "postgres://postgres:<pw>@127.0.0.1:5432/realestate" > backup-2026-09-03.sql
```

### Step 2 — Generate the migration

```bash
npx payload migrate:create i18n_locales_backfill
```

Payload diffs the config against the live DB and writes the DDL for the 9 missing
locale tables and the 3 missing columns.

### Step 3 — Inspect it for `DROP COLUMN` ⚠️

Open the generated file in `src/migrations/`. It will very likely drop the orphaned
flat columns listed in §3.3. **Those drops must run after the backfill, not before.**

### Step 4 — Inject the backfill

Paste the entire contents of `scripts/i18n-locales-backfill.sql` into `up()`,
**after** the `CREATE TABLE` / `ADD COLUMN` statements and **before** any
`DROP COLUMN`. The SQL is idempotent — it only fills empty values.

### Step 5 — Run and verify

```bash
npx payload migrate
```

Then run the verification queries at the bottom of the SQL file. Expected counts:
agents 9, developers 3, notifications 16, enquiries 4, agent_applications 6,
lead_activities 2, media 4.

### Step 6 — Re-audit

```bash
npx tsx scripts/audit-db-schema.ts     # expect 85/85, 0 missing
```

### Step 7 — Only then drop the orphans

Keep this as a **separate later migration**, after you have confirmed the backfilled
values in the Payload admin.

---

## Appendix — localization notes

- Locale tables use `_locale` (enum `_locales` = `en` | `ar`) and `_parent_id`.
- Only `locale: 'all'` returns `{en, ar}` objects from the Local API; omitting
  `locale` defaults to `en` and returns plain strings. Nothing in `src` uses
  `locale: 'all'`.
- Custom admin Field components receive labels as `{en, ar}` objects and must
  normalize them — see `src/lib/adminLabel.ts` (added earlier today, fixes the
  `ColorPicker` / `IconPicker` crash on Site Settings → Theme).
- Dashboard pages still render some localized fields raw. They currently fail earlier
  at the SQL layer, but will surface `Objects are not valid as a React child` once
  this migration lands: `customer/notifications`, `agent/notifications`,
  `customer/saved-searches`, `customer/enquiries/[id]`, `agent/leads/[id]`,
  `agent/page`. Wrap them in `pickLocalized()` from `src/i18n/localized.ts`.
