# Database Schema Audit — Payload Config vs Live Postgres

**Date:** 2026-09-03 · **Payload:** 3.88.0 · **DB:** `postgres://127.0.0.1:5432/realestate`

## Verdict

**No — the database is not in sync with the Payload config.** 12 of the 28
collections cannot be read or written at all. Every query against them throws a
SQL error.

| | |
|---|---|
| Tables expected by config | 85 |
| Tables present in DB | 76 |
| Fully in sync | 59 |
| **Tables missing entirely** | **9** |
| Tables missing columns | 2 |
| Tables with stale extra columns | 16 |
| Orphan tables (DB only) | 0 |

## Root cause

The i18n rollout (`PAYLOAD_I18N_PLAN.md`) added `localized: true` to a batch of
fields. For a localized field Payload stores the value in a `<collection>_locales`
table instead of a flat column — **but no migration was ever generated or run**, so
the `_locales` tables were never created and the old flat columns were never
dropped or backfilled.

## 1. Missing `_locales` tables (9) — collections are fully broken

```
agent_applications_locales    agent_availability_locales
enquiries_locales             feature_flags_locales
follow_ups_locales            lead_activities_locales
notifications_locales         saved_searches_locales
viewing_requests_locales
```

## 2. Missing locale columns (3) — collections are fully broken

| Table | Missing columns |
|---|---|
| `agents_locales` | `name`, `phone` |
| `developers_locales` | `website` |

**Runtime-confirmed broken collections (12):** `enquiries`, `notifications`,
`follow-ups`, `lead-activities`, `saved-searches`, `viewing-requests`,
`agent-applications`, `agent-availability`, `feature-flags`, `agents`,
`developers` — each fails with `Failed query: select …` because the locale
table/column it selects does not exist.

## 3. Stale flat columns (16 tables) — data at risk

These pre-i18n columns still exist in the DB and are ignored by Payload. They are
currently **the only copy of that data**, so a naive "drop the extras" migration
would destroy it.

| Table | Orphaned columns |
|---|---|
| `agents` | `name`, `phone` |
| `developers` | `website` |
| `enquiries` | `guest_name`, `guest_phone`, `internal_notes`, `message` |
| `notifications` | `message` |
| `follow_ups` | `title`, `notes`, `due_time` |
| `lead_activities` | `summary`, `notes`, `next_action` |
| `saved_searches` | `name`, `location`, `property_type` |
| `viewing_requests` | `customer_notes`, `customer_feedback`, `internal_notes`, `next_action` |
| `agent_applications` | `full_name`, `phone`, `bio`, `agency`, `location`, `review_notes` |
| `agent_availability` | `start_time`, `end_time`, `timezone` |
| `feature_flags` | `label`, `description` |
| `media` | `alt`, `caption` |
| `properties_locales` | `meta_image_id` |
| `projects_locales` | `meta_image_id` |
| `developers_locales` | `meta_image_id` |
| `locations_locales` | `meta_image_id` |

## Remediation plan (NOT yet run — needs sign-off)

1. **Back up the database first.**
2. Generate a migration: `npm run payload migrate:create i18n-locales`
3. **Before** running it, add data-migration SQL that copies each orphaned flat
   column into the new locale row, e.g.
   `UPDATE enquiries_locales l SET message = e.message, locale = 'en'
    FROM enquiries e WHERE l.parent_id = e.id;`
   Repeat for all 16 tables.
4. Run the migration.
5. Re-run the audit to confirm 85/85 in sync.
6. Only then drop the orphaned flat columns (separate, later migration).

> ⚠️ Steps 3 and 6 are the risky ones. Step 3 must run in the same migration as
> the table creation, and step 6 should wait until the backfill is verified.

## Fully in sync (59 tables)

`amenities`, `amenities_locales`, `amenity_categories`, `amenity_categories_locales`,
`audit_logs`, `document_types`, `document_types_locales`, `favorites`,
`feature_categories`, `feature_categories_locales`, `features`, `features_locales`,
`locations`, `media_locales`, `notification_templates`,
`notification_templates_variables`, `payload_kv`, `payload_locked_documents`,
`payload_locked_documents_rels`, `payload_migrations`, `payload_preferences`,
`payload_preferences_rels`, `plugin_ai_instructions`, `plugin_ai_instructions_images`,
`plugin_ai_instructions_locales`, `projects`, `projects_custom_highlights`,
`projects_floor_plans`, `projects_milestones`, `projects_rels`, `properties`,
`properties_agent_assignments`, `properties_floor_plans`,
`properties_property_documents`, `properties_property_media`,
`properties_property_media_locales`, `properties_rels`, `properties_status_history`,
`properties_utilities`, `properties_videos`, `properties_view_type`,
`properties_virtual_tours`, `property_custom_fields`, `property_custom_fields_locales`,
`property_custom_fields_options`, `property_custom_fields_rels`, `property_subtypes`,
`property_subtypes_locales`, `property_types`, `property_types_locales`,
`seo_settings`, `site_settings`, `site_settings_social_links`, `users`,
`users_locales`, `users_sessions`, `users_texts`, `utilities`, `utilities_locales`

## Re-running the audit

```bash
npx tsx scripts/audit-db-schema.ts
```

Loads the real `payload.config.ts` (so plugin-injected fields are included),
reads the Drizzle schema Payload expects off `payload.db.tables`, and diffs it
against `information_schema`. **Read-only** — never writes, pushes, or migrates.
Takes ~2–3 minutes; run it in the background.
