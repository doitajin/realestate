import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Un-localizes the five fields that are locale-independent by nature.
 *
 * `verify-locale-parity.ts` demanded Arabic for these, but there is nothing to
 * translate: a phone number and a URL are the same string in every language, and
 * `enquiries.message` holds free text the *customer* typed. Marking them
 * `localized: true` was the modelling error — the gate was reporting a false
 * positive, and `scripts/audit-localized-flags.ts` already declares phone/URL
 * "intentionally locale-independent" in its own `IDENTIFIER_PATTERN`.
 *
 * Localizing `enquiries.message` was wrong in *both* directions: an Arabic
 * submission leaves the `en` row empty, so the gate would flip from
 * "message (no ar)" to "message (no en)" — and the default locale would render
 * blank.
 *
 * ── The inverse of 20260915_173000 ─────────────────────────────────────────
 * That migration moved columns *into* `_locales` storage. This moves five back
 * out. Confirmed against the live schema before writing: for all five pairs the
 * parent column is **absent** and the value lives only in `<table>_locales`,
 * so this is a move, not a copy.
 *
 * ── `en` wins, `ar` fills the gaps ────────────────────────────────────────
 * Two UPDATEs per field rather than one COALESCE join: the first takes the `en`
 * value, the second only touches rows still NULL using `ar`. Rows that never had
 * a value in either locale stay NULL, which is the honest outcome — inventing one
 * would be worse than the empty cell.
 *
 * ── `enquiries.message` is `required` ─────────────────────────────────────
 * `enquiries_locales.message` is `NOT NULL` on the live schema, because the field
 * is `required: true`. Once it stops being localized, Payload generates `NOT NULL`
 * on the *parent* column instead, so this migration restores that — but only via
 * `setNotNullIfClean`, which skips the statement when any row is still NULL rather
 * than aborting the whole transaction.
 *
 * Hand-written rather than generated: `payload migrate:create` diffs the whole
 * database and blocks on interactive prompts for unrelated enum renames (same
 * reason as `20260908_180000`, `20260909_121500` and `20260915_173000`). Every
 * statement is idempotent, so re-running is safe.
 *
 * Apply on the push-managed dev database with
 * `scripts/apply-locale-migration.ts --target unlocalize-identity`.
 */

/** `[parent table, locales table, column]` — the five fields to move back out. */
export const UNLOCALIZE: Array<{
  parent: string
  column: string
  /**
   * Restore `NOT NULL` on the parent column when the data allows it. Set for
   * fields that are `required: true` in the config, because push will generate
   * `NOT NULL` for them and this migration must leave the schema in that shape.
   */
  notNull?: boolean
}> = [
  { parent: 'users', column: 'phone' },
  { parent: 'agents', column: 'phone' },
  { parent: 'agent_applications', column: 'phone' },
  { parent: 'developers', column: 'website' },
  { parent: 'enquiries', column: 'message', notNull: true },
]

const localesTable = (parent: string) => `${parent}_locales`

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

  for (const { parent, column, notNull } of UNLOCALIZE) {
    const locales = localesTable(parent)

    // 1. The parent column comes back. Nullable first: the backfill below needs
    //    to land before any NOT NULL can hold.
    statements.push(`ALTER TABLE "${parent}" ADD COLUMN IF NOT EXISTS "${column}" varchar;`)

    // 2. Backfill — `en` first, then `ar` only where the row is still NULL.
    statements.push(`
      UPDATE "${parent}" p
         SET "${column}" = l."${column}"
        FROM "${locales}" l
       WHERE l."_parent_id" = p."id"
         AND l."_locale" = 'en'
         AND l."${column}" IS NOT NULL;
    `)
    statements.push(`
      UPDATE "${parent}" p
         SET "${column}" = l."${column}"
        FROM "${locales}" l
       WHERE l."_parent_id" = p."id"
         AND l."_locale" = 'ar'
         AND p."${column}" IS NULL
         AND l."${column}" IS NOT NULL;
    `)

    // 3. The locale storage for this column goes away.
    statements.push(`ALTER TABLE "${locales}" DROP COLUMN IF EXISTS "${column}";`)

    // 4. Match what push would generate for a `required` field.
    if (notNull) statements.push(setNotNullIfClean(parent, column))
  }

  return statements
}

export function downStatements(): string[] {
  const statements: string[] = []

  for (const { parent, column, notNull } of UNLOCALIZE) {
    const locales = localesTable(parent)

    // 1. Bring the locale column back. Relax NOT NULL while backfilling: an
    //    INSERT that cannot supply a NOT NULL sibling would abort the rollback.
    statements.push(`ALTER TABLE "${locales}" ADD COLUMN IF NOT EXISTS "${column}" varchar;`)
    statements.push(`ALTER TABLE "${locales}" ALTER COLUMN "${column}" DROP NOT NULL;`)

    // 2. Synthesise the `en` locale row where it is missing, carrying the value.
    statements.push(`
      INSERT INTO "${locales}" ("_parent_id", "_locale", "${column}")
      SELECT p."id", 'en', p."${column}"
        FROM "${parent}" p
       WHERE NOT EXISTS (
         SELECT 1 FROM "${locales}" l
          WHERE l."_parent_id" = p."id" AND l."_locale" = 'en'
       );
    `)

    // 3. Refresh existing `en` rows from the parent, then drop the parent column.
    statements.push(`
      UPDATE "${locales}" l
         SET "${column}" = p."${column}"
        FROM "${parent}" p
       WHERE l."_parent_id" = p."id" AND l."_locale" = 'en';
    `)
    statements.push(`ALTER TABLE "${parent}" DROP COLUMN IF EXISTS "${column}";`)

    // 4. Restore the NOT NULL the live schema had on the locale column.
    if (notNull) statements.push(setNotNullIfClean(locales, column))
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
