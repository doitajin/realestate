import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * i18n: create the missing `*_locales` tables + locale columns, then backfill.
 *
 * A batch of fields was switched to `localized: true` in the collection configs,
 * but no migration was ever run. Payload expects localized values in a
 * `<collection>_locales` row, so every query against those collections failed
 * with `relation "…_locales" does not exist`.
 *
 * Affected: enquiries, viewing-requests, saved-searches, notifications,
 * agent-applications, lead-activities, follow-ups, agent-availability,
 * feature-flags (missing tables) and agents, developers (missing columns).
 *
 * Everything here is additive and idempotent (IF NOT EXISTS / IF NOT EXISTS
 * guards, INSERT … WHERE NOT EXISTS). The pre-i18n flat columns
 * (`enquiries.message`, `agents.name`, …) are deliberately LEFT IN PLACE — they
 * hold the only copy of the data and are only copied from, never dropped.
 * Dropping them belongs in a separate, later migration once the backfill has
 * been verified in the admin UI.
 */

type LocaleTable = {
  table: string
  parent: string
  names: string[]
  notNull: string[]
}

const LOCALE_TABLES: LocaleTable[] = [
  {
    table: 'enquiries_locales',
    parent: 'enquiries',
    names: ['guest_name', 'guest_phone', 'message', 'internal_notes'],
    notNull: ['message'],
  },
  {
    table: 'viewing_requests_locales',
    parent: 'viewing_requests',
    names: ['customer_notes', 'next_action', 'customer_feedback', 'internal_notes'],
    notNull: [],
  },
  {
    table: 'saved_searches_locales',
    parent: 'saved_searches',
    names: ['name', 'property_type', 'location'],
    notNull: ['name'],
  },
  {
    table: 'notifications_locales',
    parent: 'notifications',
    names: ['message'],
    notNull: [],
  },
  {
    table: 'agent_applications_locales',
    parent: 'agent_applications',
    names: ['full_name', 'phone', 'agency', 'location', 'bio', 'review_notes'],
    notNull: ['full_name'],
  },
  {
    table: 'lead_activities_locales',
    parent: 'lead_activities',
    names: ['summary', 'notes', 'next_action'],
    notNull: ['summary'],
  },
  {
    table: 'follow_ups_locales',
    parent: 'follow_ups',
    names: ['title', 'due_time', 'notes'],
    notNull: ['title'],
  },
  {
    table: 'agent_availability_locales',
    parent: 'agent_availability',
    names: ['timezone', 'start_time', 'end_time'],
    notNull: [],
  },
  {
    table: 'feature_flags_locales',
    parent: 'feature_flags',
    names: ['label', 'description'],
    notNull: [],
  },
]

const colDefs = ({ names, notNull }: LocaleTable) =>
  names
    .map((n) => `"${n}" varchar${notNull.includes(n) ? ' NOT NULL' : ''}`)
    .join(',\n      ')

export async function up({ db }: MigrateUpArgs): Promise<void> {
  // ── 1. Create the 9 missing locale tables ─────────────────────────────────
  for (const spec of LOCALE_TABLES) {
    await db.execute(sql.raw(`
      CREATE TABLE IF NOT EXISTS "${spec.table}" (
        ${colDefs(spec)},
        "id" serial PRIMARY KEY NOT NULL,
        "_locale" "_locales" NOT NULL,
        "_parent_id" integer NOT NULL
      );
    `))

    await db.execute(sql.raw(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = '${spec.table}_parent_id_fk'
        ) THEN
          ALTER TABLE "${spec.table}"
            ADD CONSTRAINT "${spec.table}_parent_id_fk"
            FOREIGN KEY ("_parent_id") REFERENCES "public"."${spec.parent}"("id")
            ON DELETE cascade ON UPDATE no action;
        END IF;
      END $$;
    `))

    await db.execute(sql.raw(`
      CREATE UNIQUE INDEX IF NOT EXISTS "${spec.table}_locale_parent_id_unique"
        ON "${spec.table}" USING btree ("_locale", "_parent_id");
    `))
  }

  // ── 2. Add the 3 missing locale columns ───────────────────────────────────
  // Added nullable on purpose: the tables already have rows, so NOT NULL can
  // only be applied after the backfill (step 4).
  await db.execute(sql.raw(`
    ALTER TABLE "agents_locales"     ADD COLUMN IF NOT EXISTS "name"    varchar;
    ALTER TABLE "agents_locales"     ADD COLUMN IF NOT EXISTS "phone"   varchar;
    ALTER TABLE "developers_locales" ADD COLUMN IF NOT EXISTS "website" varchar;
  `))

  // ── 3. Backfill: copy pre-i18n flat columns into the locale tables ────────
  // INSERT … SELECT (not empty-row-then-update) so NOT NULL columns are
  // satisfied on the first write.
  for (const spec of LOCALE_TABLES) {
    const names = spec.names
    await db.execute(sql.raw(`
      INSERT INTO "${spec.table}" ("_locale", "_parent_id", ${names.map((n) => `"${n}"`).join(', ')})
      SELECT 'en', p.id, ${names.map((n) => `p."${n}"`).join(', ')}
      FROM "${spec.parent}" p
      WHERE NOT EXISTS (
        SELECT 1 FROM "${spec.table}" l
        WHERE l."_parent_id" = p.id AND l."_locale" = 'en'
      );
    `))
  }

  // agents / developers: locale tables already existed, so INSERT the missing
  // locale rows and top up any values that are still empty.
  await db.execute(sql.raw(`
    INSERT INTO "agents_locales" ("_locale", "_parent_id", "name", "phone")
    SELECT 'en', p.id, p."name", p."phone"
    FROM "agents" p
    WHERE NOT EXISTS (
      SELECT 1 FROM "agents_locales" l WHERE l."_parent_id" = p.id AND l."_locale" = 'en'
    );

    UPDATE "agents_locales" l SET
      "name"  = COALESCE(l."name",  p."name"),
      "phone" = COALESCE(l."phone", p."phone")
    FROM "agents" p
    WHERE l."_parent_id" = p.id AND l."_locale" = 'en';
  `))

  await db.execute(sql.raw(`
    INSERT INTO "developers_locales" ("_locale", "_parent_id", "website")
    SELECT 'en', p.id, p."website"
    FROM "developers" p
    WHERE NOT EXISTS (
      SELECT 1 FROM "developers_locales" l WHERE l."_parent_id" = p.id AND l."_locale" = 'en'
    );

    UPDATE "developers_locales" l SET
      "website" = COALESCE(l."website", p."website")
    FROM "developers" p
    WHERE l."_parent_id" = p.id AND l."_locale" = 'en';
  `))

  // media: alt/caption are localized; most rows were already migrated, this
  // closes the remaining gap.
  await db.execute(sql.raw(`
    INSERT INTO "media_locales" ("_locale", "_parent_id", "alt", "caption")
    SELECT 'en', m.id, m."alt", m."caption"
    FROM "media" m
    WHERE (m."alt" IS NOT NULL OR m."caption" IS NOT NULL)
      AND NOT EXISTS (
        SELECT 1 FROM "media_locales" l WHERE l."_parent_id" = m.id AND l."_locale" = 'en'
      );

    UPDATE "media_locales" l SET
      "alt"     = COALESCE(l."alt",     m."alt"),
      "caption" = COALESCE(l."caption", m."caption")
    FROM "media" m
    WHERE l."_parent_id" = m.id AND l."_locale" = 'en';
  `))

  // ── 4. Enforce NOT NULL only where the backfill left no NULLs ─────────────
  await db.execute(sql.raw(`
    DO $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM "agents_locales" WHERE "name" IS NULL) THEN
        ALTER TABLE "agents_locales" ALTER COLUMN "name" SET NOT NULL;
      END IF;
    END $$;
  `))
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  // Revert in reverse order. The orphaned flat columns are untouched, so no
  // data is lost by rolling back.
  await db.execute(sql.raw(`
    ALTER TABLE "agents_locales"     DROP COLUMN IF EXISTS "name";
    ALTER TABLE "agents_locales"     DROP COLUMN IF EXISTS "phone";
    ALTER TABLE "developers_locales" DROP COLUMN IF EXISTS "website";
  `))

  for (const spec of LOCALE_TABLES) {
    await db.execute(sql.raw(`DROP TABLE IF EXISTS "${spec.table}" CASCADE;`))
  }
}
