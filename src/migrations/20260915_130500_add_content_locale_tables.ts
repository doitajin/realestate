import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Moves the remaining content-bearing fields into their `_locales` tables so
 * Arabic values can be stored alongside English.
 *
 * Payload's Postgres adapter stores a localized field in a sibling
 * `<table>_locales` table, keyed by `_parent_id` + `_locale`. Marking an
 * existing field `localized: true` therefore **moves the column** — and without
 * a backfill the existing English text is orphaned and the field renders blank.
 * This migration creates the tables, copies the current values in as the `en`
 * row, and only then relaxes the source `NOT NULL` constraints.
 *
 * Hand-written rather than generated: `payload migrate:create` diffs the whole
 * database and opens interactive prompts for unrelated enums (same reason as
 * `20260908_180000` and `20260909_121500`). Every statement is idempotent, so
 * re-running is safe.
 *
 * ── Type conventions (verified against this database) ──────────────────────
 *  • The locale enum is named `_locales` (values `en`, `ar`). Drizzle push
 *    creates that name; the older `enum__locales` name is not present here.
 *  • `_locales` tables for a COLLECTION have `_parent_id integer`.
 *  • `_locales` tables for an ARRAY field have `_parent_id varchar`, matching
 *    the array table's own `id varchar` primary key.
 *  • `id` is `serial PRIMARY KEY` in every `_locales` table.
 *
 * ── Why `NOT NULL` is relaxed ──────────────────────────────────────────────
 * Once a field is localized, Payload stops writing it to the parent table.
 * Leaving `NOT NULL` in place would break inserts on a freshly migrated
 * database — the same trap documented for `users.name` in `20260909_121500`.
 *
 * ── Statement builders are exported ────────────────────────────────────────
 * `upStatements()` / `downStatements()` return plain SQL strings. The Payload
 * migration below runs them through the drizzle adapter; `scripts/apply-locale-
 * migration.ts` runs the identical strings through `pg` so a drizzle-push dev
 * database (whose `payload_migrations` holds only the `dev` marker) can be
 * brought to the same state without replaying the whole migration chain.
 */

/** Array fields whose localized columns move into a new `<parent>_locales`. */
const ARRAY_TABLES: Array<{
  parent: string
  columns: string[]
  relaxNotNull: string[]
}> = [
  {
    parent: 'projects_custom_highlights',
    columns: ['title', 'description'],
    relaxNotNull: ['title'],
  },
  {
    parent: 'projects_floor_plans',
    columns: ['title'],
    relaxNotNull: ['title'],
  },
  {
    parent: 'projects_milestones',
    columns: ['phase', 'title', 'timeframe', 'description'],
    relaxNotNull: ['title'],
  },
  {
    parent: 'properties_videos',
    columns: ['caption'],
    relaxNotNull: [],
  },
  {
    parent: 'properties_floor_plans',
    columns: ['title', 'floor'],
    relaxNotNull: ['title'],
  },
]

/**
 * Localized columns added to an `_locales` table that already exists.
 * The source column on the parent collection keeps the same name.
 */
const EXISTING_LOCALES: Array<{
  table: string
  parent: string
  columns: string[]
  relaxNotNull: string[]
}> = [
  {
    table: 'developers_locales',
    parent: 'developers',
    columns: ['name'],
    relaxNotNull: ['name'],
  },
  {
    table: 'properties_locales',
    parent: 'properties',
    columns: ['address_landmark'],
    relaxNotNull: [],
  },
  {
    table: 'properties_property_media_locales',
    parent: 'properties_property_media',
    columns: ['alt_text'],
    relaxNotNull: [],
  },
]

/** `ALTER COLUMN ... SET NOT NULL`, skipped when the column still holds NULLs. */
const setNotNullIfClean = (table: string, column: string): string => `
  DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM "${table}" WHERE "${column}" IS NULL) THEN
      ALTER TABLE "${table}" ALTER COLUMN "${column}" SET NOT NULL;
    END IF;
  END $$;
`

export function upStatements(): string[] {
  const statements: string[] = []

  // ── 0. Locale enum ────────────────────────────────────────────────────────
  statements.push(`
    DO $$ BEGIN
      CREATE TYPE "_locales" AS ENUM ('en', 'ar');
    EXCEPTION WHEN duplicate_object THEN null;
    END $$;
  `)

  // ── 1. New `_locales` siblings for localized array fields ────────────────
  for (const { parent, columns, relaxNotNull } of ARRAY_TABLES) {
    const locales = `${parent}_locales`
    const colDefs = columns.map((c) => `"${c}" varchar`).join(',\n        ')
    const insertCols = columns.map((c) => `"${c}"`).join(', ')
    const selectCols = columns.map((c) => `p."${c}"`).join(', ')

    statements.push(`
      CREATE TABLE IF NOT EXISTS "${locales}" (
        ${colDefs},
        "id" serial PRIMARY KEY NOT NULL,
        "_locale" "_locales" NOT NULL,
        "_parent_id" varchar NOT NULL
      );
    `)

    statements.push(`
      DO $$ BEGIN
        ALTER TABLE "${locales}"
          ADD CONSTRAINT "${locales}_parent_id_fk"
          FOREIGN KEY ("_parent_id") REFERENCES "${parent}"("id") ON DELETE CASCADE;
      EXCEPTION WHEN duplicate_object THEN null;
      END $$;
    `)

    // Backfill the existing single-language content as the `en` row.
    statements.push(`
      INSERT INTO "${locales}" ("_parent_id", "_locale", ${insertCols})
      SELECT p."id", 'en', ${selectCols}
        FROM "${parent}" p
       WHERE NOT EXISTS (
         SELECT 1 FROM "${locales}" l
          WHERE l."_parent_id" = p."id" AND l."_locale" = 'en'
       );
    `)

    for (const c of relaxNotNull) {
      statements.push(`ALTER TABLE "${parent}" ALTER COLUMN "${c}" DROP NOT NULL;`)
    }
  }

  // ── 2. Columns added to an existing `_locales` table ─────────────────────
  for (const { table, parent, columns, relaxNotNull } of EXISTING_LOCALES) {
    const insertCols = columns.map((c) => `"${c}"`).join(', ')
    const selectCols = columns.map((c) => `p."${c}"`).join(', ')

    for (const c of columns) {
      statements.push(`ALTER TABLE "${table}" ADD COLUMN IF NOT EXISTS "${c}" varchar;`)
    }

    statements.push(`
      INSERT INTO "${table}" ("_parent_id", "_locale", ${insertCols})
      SELECT p."id", 'en', ${selectCols}
        FROM "${parent}" p
       WHERE NOT EXISTS (
         SELECT 1 FROM "${table}" l
          WHERE l."_parent_id" = p."id" AND l."_locale" = 'en'
       );
    `)

    // Existing rows predate the column, so fill only the NULLs.
    statements.push(`
      UPDATE "${table}" l
         SET ${columns.map((c) => `"${c}" = COALESCE(l."${c}", p."${c}")`).join(', ')}
        FROM "${parent}" p
       WHERE l."_parent_id" = p."id" AND l."_locale" = 'en';
    `)

    for (const c of relaxNotNull) {
      statements.push(`ALTER TABLE "${parent}" ALTER COLUMN "${c}" DROP NOT NULL;`)
    }
  }

  return statements
}

export function downStatements(): string[] {
  const statements: string[] = []

  // Copy the `en` values back onto the parent tables before dropping the
  // locale storage, so no content is lost on rollback.
  for (const { parent, columns, relaxNotNull } of ARRAY_TABLES) {
    const locales = `${parent}_locales`

    statements.push(`
      UPDATE "${parent}" p
         SET ${columns.map((c) => `"${c}" = l."${c}"`).join(', ')}
        FROM "${locales}" l
       WHERE l."_parent_id" = p."id" AND l."_locale" = 'en';
    `)
    statements.push(`DROP TABLE IF EXISTS "${locales}" CASCADE;`)

    for (const c of relaxNotNull) statements.push(setNotNullIfClean(parent, c))
  }

  for (const { table, parent, columns, relaxNotNull } of EXISTING_LOCALES) {
    statements.push(`
      UPDATE "${parent}" p
         SET ${columns.map((c) => `"${c}" = l."${c}"`).join(', ')}
        FROM "${table}" l
       WHERE l."_parent_id" = p."id" AND l."_locale" = 'en';
    `)

    for (const c of columns) {
      statements.push(`ALTER TABLE "${table}" DROP COLUMN IF EXISTS "${c}";`)
    }

    for (const c of relaxNotNull) statements.push(setNotNullIfClean(parent, c))
  }

  return statements
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  for (const statement of upStatements()) {
    await db.execute(sql.raw(statement))
  }
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  for (const statement of downStatements()) {
    await db.execute(sql.raw(statement))
  }
}
