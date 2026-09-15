import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Moves the last 19 content-bearing fields into `_locales` storage, so the
 * remaining English-only admin/public values can hold Arabic too.
 *
 * These are the fields `scripts/audit-localized-flags.ts --triage` reported as
 * TRANSLATABLE. Marking them `localized: true` in the config **moves the column**
 * — Payload stops writing the parent column and reads from `<table>_locales`
 * instead — so without this migration the values would render blank and, on a
 * fresh database, inserts would fail on the `NOT NULL` columns.
 *
 * ── Shapes are taken from Payload, not guessed ─────────────────────────────
 * Every table/column/constraint below was read off a **drizzle-push generated**
 * schema: a scratch database (`realestate_probe`) was created, Payload booted
 * against it with `PAYLOAD_DB_PUSH=true`, and the result diffed against dev.
 * That matters because this database had **no localized global** before now —
 * all 32 pre-existing `_locales` tables belong to collections — so the global
 * shape had no precedent to copy. Confirmed by that diff:
 *
 *   • a localized GLOBAL gets `<slug>_locales` with `_parent_id integer`
 *     (`seo_settings_locales`, `site_settings_locales`);
 *   • a localized ARRAY field gets `<array>_locales` with `_parent_id varchar`,
 *     matching the array table's own `id varchar` PK
 *     (`site_settings_page_seo_locales`, `property_custom_fields_options_locales`);
 *   • every locale table carries `_parent_id_fk … ON DELETE CASCADE` and a
 *     unique index on `(_locale, _parent_id)`.
 *
 * ── Two of the locale tables already exist ─────────────────────────────────
 * `notifications_locales` and `property_custom_fields_locales` were created by
 * an earlier localization of their *other* text fields, so this migration only
 * adds columns to them. That makes the backfill asymmetric — see the
 * `backfillInsert` note on `EXTEND_LOCALES`: a locale row can only be
 * synthesised where the table has no other `NOT NULL` column.
 *
 * ── Data columns are nullable, deliberately ────────────────────────────────
 * Push generates `NOT NULL` for required fields (`notification_templates.name`,
 * `reviews.comment`). This migration leaves the new data columns nullable, for
 * two reasons: it matches the 32 `_locales` tables the earlier hand-written
 * migration created (which are all nullable), and a `NOT NULL` locale column
 * fails the insert when Payload writes a locale row with an empty value. The
 * parent-side `NOT NULL` is relaxed below for the same reason.
 *
 * Hand-written rather than generated: `payload migrate:create` diffs the whole
 * database and blocks on interactive prompts for unrelated enum renames (same
 * reason as `20260908_180000`, `20260909_121500` and `20260915_130500`). Every
 * statement is idempotent, so re-running — or running this through
 * `payload migrate` on a migration-managed database — is safe.
 *
 * Apply on the push-managed dev database with
 * `scripts/apply-locale-migration.ts --target settings-review`.
 */

/** New `_locales` siblings created from scratch. */
export const NEW_LOCALES: Array<{
  parent: string
  /** `integer` for collections/globals, `varchar` for array fields. */
  parentIdType: 'integer' | 'varchar'
  columns: string[]
}> = [
  // ── notification-templates ──
  {
    parent: 'notification_templates',
    parentIdType: 'integer',
    columns: ['name', 'subject', 'body'],
  },
  // ── reviews ──
  {
    parent: 'reviews',
    parentIdType: 'integer',
    columns: ['title', 'comment', 'response_body'],
  },
  // ── globals: seo-settings / site-settings ──
  {
    parent: 'seo_settings',
    parentIdType: 'integer',
    columns: ['default_title', 'default_description'],
  },
  {
    parent: 'site_settings',
    parentIdType: 'integer',
    columns: ['address', 'maintenance_message', 'legal_registered_address', 'legal_dpo_name'],
  },
  // ── arrays ──
  {
    parent: 'site_settings_page_seo',
    parentIdType: 'varchar',
    columns: ['title', 'description'],
  },
  {
    parent: 'property_custom_fields_options',
    parentIdType: 'varchar',
    columns: ['label'],
  },
]

/** Columns added to an `_locales` table that already exists. */
export const EXTEND_LOCALES: Array<{
  parent: string
  columns: string[]
  /**
   * Whether a missing `en` locale row may be synthesised from the parent.
   *
   * This is only safe when the locale table carries **no other `NOT NULL`
   * column**, because the INSERT lists just the new columns and cannot supply
   * them. Verified against the live schema:
   *
   *   • `notifications_locales` — NOT NULL is `id`/`_locale`/`_parent_id` only
   *     (`message` is nullable), so the insert is valid. → `true`
   *   • `property_custom_fields_locales` — `name` is `NOT NULL` (localized and
   *     required) and the parent's `name` column **no longer exists**, so there
   *     is no source for it. Synthesising a row would fail the insert. → `false`
   *
   * With `false`, the `UPDATE` below still migrates every row that already has a
   * locale row — which is all of them in practice, since Payload wrote a locale
   * row for every save after `name` became localized. Rows with no locale row
   * are counted by `--preflight` so the residual gap is measured, not hidden.
   */
  backfillInsert: boolean
}> = [
  { parent: 'notifications', columns: ['title'], backfillInsert: true },
  {
    parent: 'property_custom_fields',
    columns: ['default_value', 'placeholder', 'unit'],
    backfillInsert: false,
  },
]

/**
 * Parent columns that must stop being `NOT NULL`: once a field is localized,
 * Payload no longer writes the parent column, so a `NOT NULL` there breaks
 * inserts on a freshly migrated database. Every column listed here was confirmed
 * `NOT NULL` on the live schema.
 */
const RELAX_NOT_NULL: Array<[table: string, column: string]> = [
  ['notification_templates', 'name'],
  ['notification_templates', 'body'],
  ['notifications', 'title'],
  ['property_custom_fields_options', 'label'],
  ['reviews', 'comment'],
]

/** Exported so `scripts/apply-locale-migration.ts --verify` checks the same list. */
export { RELAX_NOT_NULL }

/** `ALTER COLUMN ... SET NOT NULL`, skipped when the column still holds NULLs. */
const setNotNullIfClean = (table: string, column: string): string => `
  DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM "${table}" WHERE "${column}" IS NULL) THEN
      ALTER TABLE "${table}" ALTER COLUMN "${column}" SET NOT NULL;
    END IF;
  END $$;
`

const backfillEn = (locales: string, parent: string, columns: string[]): string => `
  INSERT INTO "${locales}" ("_parent_id", "_locale", ${columns.map((c) => `"${c}"`).join(', ')})
  SELECT p."id", 'en', ${columns.map((c) => `p."${c}"`).join(', ')}
    FROM "${parent}" p
   WHERE NOT EXISTS (
     SELECT 1 FROM "${locales}" l
      WHERE l."_parent_id" = p."id" AND l."_locale" = 'en'
   );
`

export function upStatements(): string[] {
  const statements: string[] = []

  // ── 0. Locale enum (already present on any migrated database) ────────────
  statements.push(`
    DO $$ BEGIN
      CREATE TYPE "_locales" AS ENUM ('en', 'ar');
    EXCEPTION WHEN duplicate_object THEN null;
    END $$;
  `)

  // ── 1. New `_locales` siblings ───────────────────────────────────────────
  for (const { parent, parentIdType, columns } of NEW_LOCALES) {
    const locales = `${parent}_locales`

    statements.push(`
      CREATE TABLE IF NOT EXISTS "${locales}" (
        ${columns.map((c) => `"${c}" varchar`).join(',\n        ')},
        "id" serial PRIMARY KEY NOT NULL,
        "_locale" "_locales" NOT NULL,
        "_parent_id" ${parentIdType} NOT NULL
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

    // Payload's own schema carries this index; without it a parent can end up
    // with two rows for the same locale.
    statements.push(`
      CREATE UNIQUE INDEX IF NOT EXISTS "${locales}_locale_parent_id_unique"
        ON "${locales}" ("_locale", "_parent_id");
    `)

    statements.push(backfillEn(locales, parent, columns))
  }

  // ── 2. Columns added to an existing `_locales` table ─────────────────────
  for (const { parent, columns, backfillInsert } of EXTEND_LOCALES) {
    const locales = `${parent}_locales`

    for (const c of columns) {
      statements.push(`ALTER TABLE "${locales}" ADD COLUMN IF NOT EXISTS "${c}" varchar;`)
    }

    // Create the locale row only where the table's other columns allow it.
    if (backfillInsert) {
      statements.push(backfillEn(locales, parent, columns))
    }

    // Rows that predate the column: fill only the NULLs. Safe either way — an
    // UPDATE cannot violate a NOT NULL constraint on a column it never touches.
    statements.push(`
      UPDATE "${locales}" l
         SET ${columns.map((c) => `"${c}" = COALESCE(l."${c}", p."${c}")`).join(', ')}
        FROM "${parent}" p
       WHERE l."_parent_id" = p."id" AND l."_locale" = 'en';
    `)
  }

  // ── 3. Parent columns stop being NOT NULL ────────────────────────────────
  for (const [table, column] of RELAX_NOT_NULL) {
    statements.push(`ALTER TABLE "${table}" ALTER COLUMN "${column}" DROP NOT NULL;`)
  }

  return statements
}

export function downStatements(): string[] {
  const statements: string[] = []

  // Copy the `en` values back onto the parent tables before removing the locale
  // storage, so no content is lost on rollback.
  for (const { parent, columns } of NEW_LOCALES) {
    const locales = `${parent}_locales`
    statements.push(`
      UPDATE "${parent}" p
         SET ${columns.map((c) => `"${c}" = l."${c}"`).join(', ')}
        FROM "${locales}" l
       WHERE l."_parent_id" = p."id" AND l."_locale" = 'en';
    `)
    statements.push(`DROP TABLE IF EXISTS "${locales}" CASCADE;`)
  }

  for (const { parent, columns } of EXTEND_LOCALES) {
    const locales = `${parent}_locales`
    statements.push(`
      UPDATE "${parent}" p
         SET ${columns.map((c) => `"${c}" = l."${c}"`).join(', ')}
        FROM "${locales}" l
       WHERE l."_parent_id" = p."id" AND l."_locale" = 'en';
    `)
    for (const c of columns) {
      statements.push(`ALTER TABLE "${locales}" DROP COLUMN IF EXISTS "${c}";`)
    }
  }

  for (const [table, column] of RELAX_NOT_NULL) {
    statements.push(setNotNullIfClean(table, column))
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
