-- =============================================================================
-- i18n locale backfill  —  RealEstate Payload CMS
-- =============================================================================
-- Context: a batch of fields was set to `localized: true` in the collection
-- configs, but no migration was ever run. Payload now expects those values in
-- `<collection>_locales` tables that do not exist yet (9 of them), while the
-- pre-i18n flat columns still hold the only copy of the data.
--
-- HOW TO USE
--   1. `npx payload migrate:create i18n_locales_backfill`
--   2. Open the generated file in src/migrations/
--   3. PASTE THIS ENTIRE FILE into `up()`, positioned AFTER the CREATE TABLE /
--      ADD COLUMN statements but BEFORE any DROP COLUMN statements.
--      ⚠️ Ordering matters: if the generated migration drops the flat columns
--      first, the data is gone and this backfill can do nothing.
--   4. `npx payload migrate`
--
-- The backfill only writes into rows where the locale value is still empty, so
-- it is safe to re-run (idempotent).
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. Create an 'en' locale row wherever one is missing
--    (agents: 9 parents / 7 locale rows; developers: 4 / 3 — these gaps would
--    otherwise silently drop rows from localized reads)
-- -----------------------------------------------------------------------------
INSERT INTO "agents_locales" ("_locale", "_parent_id")
SELECT 'en', p.id FROM "agents" p
WHERE NOT EXISTS (SELECT 1 FROM "agents_locales" l WHERE l."_parent_id" = p.id AND l."_locale" = 'en');

INSERT INTO "developers_locales" ("_locale", "_parent_id")
SELECT 'en', p.id FROM "developers" p
WHERE NOT EXISTS (SELECT 1 FROM "developers_locales" l WHERE l."_parent_id" = p.id AND l."_locale" = 'en');

-- -----------------------------------------------------------------------------
-- 2. agents_locales  ←  agents.name, agents.phone        (9 rows of data)
-- -----------------------------------------------------------------------------
UPDATE "agents_locales" l SET
  "name"  = COALESCE(l."name",  p."name"),
  "phone" = COALESCE(l."phone", p."phone")
FROM "agents" p
WHERE l."_parent_id" = p.id AND l."_locale" = 'en';

-- -----------------------------------------------------------------------------
-- 3. developers_locales  ←  developers.website           (3 rows of data)
-- -----------------------------------------------------------------------------
UPDATE "developers_locales" l SET
  "website" = COALESCE(l."website", p."website")
FROM "developers" p
WHERE l."_parent_id" = p.id AND l."_locale" = 'en';

-- -----------------------------------------------------------------------------
-- 4. media_locales  ←  media.alt, media.caption          (4 rows with alt)
--    Already partially migrated; this closes the remaining gap.
-- -----------------------------------------------------------------------------
INSERT INTO "media_locales" ("_locale", "_parent_id")
SELECT 'en', m.id FROM "media" m
WHERE (m."alt" IS NOT NULL OR m."caption" IS NOT NULL)
  AND NOT EXISTS (SELECT 1 FROM "media_locales" l WHERE l."_parent_id" = m.id AND l."_locale" = 'en');

UPDATE "media_locales" l SET
  "alt"     = COALESCE(l."alt",     m."alt"),
  "caption" = COALESCE(l."caption", m."caption")
FROM "media" m
WHERE l."_parent_id" = m.id AND l."_locale" = 'en';


-- =============================================================================
-- 5. The 9 brand-new locale tables
--    Run these AFTER the generated DDL has created each table.
-- =============================================================================

-- ── agent_applications_locales ───────────────────────────────────────────────
INSERT INTO "agent_applications_locales" ("_locale", "_parent_id")
SELECT 'en', p.id FROM "agent_applications" p
WHERE NOT EXISTS (SELECT 1 FROM "agent_applications_locales" l WHERE l."_parent_id" = p.id AND l."_locale" = 'en');

UPDATE "agent_applications_locales" l SET
  "full_name"    = COALESCE(l."full_name",    p."full_name"),
  "phone"        = COALESCE(l."phone",        p."phone"),
  "agency"       = COALESCE(l."agency",       p."agency"),
  "location"     = COALESCE(l."location",     p."location"),
  "bio"          = COALESCE(l."bio",          p."bio"),
  "review_notes" = COALESCE(l."review_notes", p."review_notes")
FROM "agent_applications" p
WHERE l."_parent_id" = p.id AND l."_locale" = 'en';

-- ── agent_availability_locales ───────────────────────────────────────────────
INSERT INTO "agent_availability_locales" ("_locale", "_parent_id")
SELECT 'en', p.id FROM "agent_availability" p
WHERE NOT EXISTS (SELECT 1 FROM "agent_availability_locales" l WHERE l."_parent_id" = p.id AND l."_locale" = 'en');

UPDATE "agent_availability_locales" l SET
  "timezone"   = COALESCE(l."timezone",   p."timezone"),
  "start_time" = COALESCE(l."start_time", p."start_time"),
  "end_time"   = COALESCE(l."end_time",   p."end_time")
FROM "agent_availability" p
WHERE l."_parent_id" = p.id AND l."_locale" = 'en';

-- ── enquiries_locales ────────────────────────────────────────────────────────
INSERT INTO "enquiries_locales" ("_locale", "_parent_id")
SELECT 'en', p.id FROM "enquiries" p
WHERE NOT EXISTS (SELECT 1 FROM "enquiries_locales" l WHERE l."_parent_id" = p.id AND l."_locale" = 'en');

UPDATE "enquiries_locales" l SET
  "guest_name"     = COALESCE(l."guest_name",     p."guest_name"),
  "guest_phone"    = COALESCE(l."guest_phone",    p."guest_phone"),
  "message"        = COALESCE(l."message",        p."message"),
  "internal_notes" = COALESCE(l."internal_notes", p."internal_notes")
FROM "enquiries" p
WHERE l."_parent_id" = p.id AND l."_locale" = 'en';

-- ── feature_flags_locales ────────────────────────────────────────────────────
INSERT INTO "feature_flags_locales" ("_locale", "_parent_id")
SELECT 'en', p.id FROM "feature_flags" p
WHERE NOT EXISTS (SELECT 1 FROM "feature_flags_locales" l WHERE l."_parent_id" = p.id AND l."_locale" = 'en');

UPDATE "feature_flags_locales" l SET
  "label"       = COALESCE(l."label",       p."label"),
  "description" = COALESCE(l."description", p."description")
FROM "feature_flags" p
WHERE l."_parent_id" = p.id AND l."_locale" = 'en';

-- ── follow_ups_locales ───────────────────────────────────────────────────────
INSERT INTO "follow_ups_locales" ("_locale", "_parent_id")
SELECT 'en', p.id FROM "follow_ups" p
WHERE NOT EXISTS (SELECT 1 FROM "follow_ups_locales" l WHERE l."_parent_id" = p.id AND l."_locale" = 'en');

UPDATE "follow_ups_locales" l SET
  "title"    = COALESCE(l."title",    p."title"),
  "notes"    = COALESCE(l."notes",    p."notes"),
  "due_time" = COALESCE(l."due_time", p."due_time")
FROM "follow_ups" p
WHERE l."_parent_id" = p.id AND l."_locale" = 'en';

-- ── lead_activities_locales ──────────────────────────────────────────────────
INSERT INTO "lead_activities_locales" ("_locale", "_parent_id")
SELECT 'en', p.id FROM "lead_activities" p
WHERE NOT EXISTS (SELECT 1 FROM "lead_activities_locales" l WHERE l."_parent_id" = p.id AND l."_locale" = 'en');

UPDATE "lead_activities_locales" l SET
  "summary"     = COALESCE(l."summary",     p."summary"),
  "notes"       = COALESCE(l."notes",       p."notes"),
  "next_action" = COALESCE(l."next_action", p."next_action")
FROM "lead_activities" p
WHERE l."_parent_id" = p.id AND l."_locale" = 'en';

-- ── notifications_locales  (16 rows — the largest backfill) ──────────────────
INSERT INTO "notifications_locales" ("_locale", "_parent_id")
SELECT 'en', p.id FROM "notifications" p
WHERE NOT EXISTS (SELECT 1 FROM "notifications_locales" l WHERE l."_parent_id" = p.id AND l."_locale" = 'en');

UPDATE "notifications_locales" l SET
  "message" = COALESCE(l."message", p."message")
FROM "notifications" p
WHERE l."_parent_id" = p.id AND l."_locale" = 'en';

-- ── saved_searches_locales ───────────────────────────────────────────────────
INSERT INTO "saved_searches_locales" ("_locale", "_parent_id")
SELECT 'en', p.id FROM "saved_searches" p
WHERE NOT EXISTS (SELECT 1 FROM "saved_searches_locales" l WHERE l."_parent_id" = p.id AND l."_locale" = 'en');

UPDATE "saved_searches_locales" l SET
  "name"          = COALESCE(l."name",          p."name"),
  "property_type" = COALESCE(l."property_type", p."property_type"),
  "location"      = COALESCE(l."location",      p."location")
FROM "saved_searches" p
WHERE l."_parent_id" = p.id AND l."_locale" = 'en';

-- ── viewing_requests_locales ─────────────────────────────────────────────────
INSERT INTO "viewing_requests_locales" ("_locale", "_parent_id")
SELECT 'en', p.id FROM "viewing_requests" p
WHERE NOT EXISTS (SELECT 1 FROM "viewing_requests_locales" l WHERE l."_parent_id" = p.id AND l."_locale" = 'en');

UPDATE "viewing_requests_locales" l SET
  "customer_notes"    = COALESCE(l."customer_notes",    p."customer_notes"),
  "customer_feedback" = COALESCE(l."customer_feedback", p."customer_feedback"),
  "internal_notes"    = COALESCE(l."internal_notes",    p."internal_notes"),
  "next_action"       = COALESCE(l."next_action",       p."next_action")
FROM "viewing_requests" p
WHERE l."_parent_id" = p.id AND l."_locale" = 'en';


-- =============================================================================
-- 6. VERIFY — run this before allowing any DROP COLUMN.
--    Every count should match its source table.
-- =============================================================================
-- SELECT 'agents',            count(*) FROM agents_locales            WHERE "name"  IS NOT NULL;   -- expect 9
-- SELECT 'developers',        count(*) FROM developers_locales        WHERE "website" IS NOT NULL; -- expect 3
-- SELECT 'notifications',     count(*) FROM notifications_locales     WHERE "message" IS NOT NULL; -- expect 16
-- SELECT 'enquiries',         count(*) FROM enquiries_locales         WHERE "message" IS NOT NULL; -- expect 4
-- SELECT 'agent_applications',count(*) FROM agent_applications_locales WHERE "full_name" IS NOT NULL; -- expect 6
-- SELECT 'lead_activities',   count(*) FROM lead_activities_locales   WHERE "summary" IS NOT NULL; -- expect 2
-- SELECT 'media',             count(*) FROM media_locales             WHERE "alt" IS NOT NULL;     -- expect 4
