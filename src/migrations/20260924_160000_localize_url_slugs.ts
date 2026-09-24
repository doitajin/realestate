import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Localizes the four slugs that appear in a public URL.
 *
 * Only four of the thirteen `slug` fields are URL-addressed — the routes are
 * `/properties/[slug]`, `/projects/[slug]`, `/developers/[slug]` and
 * `/locations/[slug]`. The other nine (property types/subtypes, amenities,
 * features, utilities, document types…) are taxonomy keys: the search page
 * filters by **id** (`?location=4&propertyType=5`), so their slugs never reach a
 * URL and localizing them would buy nothing while adding nine more places for a
 * write to fail. Verified against `src/app/(frontend)/[locale]/**` before
 * writing this.
 *
 * ── This migration cannot break a URL, by construction ─────────────────────
 * That is the whole design constraint, because Payload does **not** apply
 * `fallbackLocale` to queries. `getTableColumnFromPath` adds
 * `eq(<locales table>._locale, locale)` to every localized path, and
 * `collections/operations/find` passes `fallbackLocale` only to `afterRead`.
 * So a `where: { slug: { equals } }` in locale `ar` matches `ar` rows **only**.
 *
 * Consequence: moving `slug` into `_locales` and leaving the `ar` row NULL would
 * make `/ar/properties/<english-slug>` — today's live URL — answer 404 the
 * instant this ran. Fallback would not save it.
 *
 * So both locale rows are backfilled with the value the page serves *today*:
 * `en` verbatim from the parent column, and `ar` with that same string, because
 * an Arabic visitor is being served the English slug right now. Net effect on
 * URLs: **none**. Arabic slugs are then applied separately, by
 * `scripts/seed-arabic.ts` (the sanctioned mechanism for Arabic *content* —
 * this migration is schema plus a mechanical, URL-preserving backfill). They are
 * deliberately not invented here.
 *
 * ── `required` was relaxed, so the locale column is nullable ───────────────
 * `properties`, `projects` and `locations` had `slug: required: true`, which in
 * the parent table means `NOT NULL`. Payload also makes a *localized* required
 * field `NOT NULL` in the `_locales` table — so keeping `required` would turn any
 * `ar` write that omits the slug into a hard validation error. That is the
 * documented `localized + required` trap, and it would be a new instance of it in
 * four more collections. `required` is therefore dropped from all four and the
 * locale column is plain `varchar`, matching the regenerated schema exactly.
 *
 * ── Index shape ────────────────────────────────────────────────────────────
 * Uniqueness moves from `UNIQUE (slug)` on the parent to
 * `UNIQUE (slug, _locale)` on the locales table — the name is reused, because
 * `buildIndexName` derives it from the **parent** table (`properties_slug_idx`,
 * same as the existing `properties_title_idx`). Confirmed by regenerating
 * `payload-generated-schema.ts` and reading the result rather than deriving it.
 * The old index is dropped first: index names are schema-scoped in Postgres, so
 * the same name cannot exist on both tables at once.
 *
 * Hand-written rather than generated: `payload migrate:create` diffs the whole
 * database and blocks on interactive prompts for unrelated enum renames (same
 * reason as `20260908_180000`, `20260909_121500`, `20260915_173000` and
 * `20260924_140000`). Every statement is idempotent, so re-running is safe.
 *
 * Apply on the push-managed dev database with
 * `scripts/apply-locale-migration.ts --target localize-slugs`.
 */

/**
 * `[parent table, locales table]` for the four URL-addressed slugs.
 *
 * `notNull` records whether the **parent** column was `NOT NULL` before this
 * migration, which is what `downStatements()` must restore — the config no longer
 * declares `required`, so nothing else remembers it.
 */
export const LOCALIZE_SLUGS: Array<{
  parent: string
  column: string
  notNull?: boolean
}> = [
  { parent: 'properties', column: 'slug', notNull: true },
  { parent: 'projects', column: 'slug', notNull: true },
  { parent: 'developers', column: 'slug' },
  { parent: 'locations', column: 'slug', notNull: true },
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

  for (const { parent, column } of LOCALIZE_SLUGS) {
    const locales = localesTable(parent)

    // 1. The locale column arrives. Nullable: the backfill has to land before
    //    anything can require it, and the config no longer says `required`.
    statements.push(`ALTER TABLE "${locales}" ADD COLUMN IF NOT EXISTS "${column}" varchar;`)

    // 2. `en` takes the parent value verbatim. Never re-slugified: these are
    //    live URLs, and a "cleaned up" slug is a 404.
    statements.push(`
      UPDATE "${locales}" l
         SET "${column}" = p."${column}"
        FROM "${parent}" p
       WHERE l."_parent_id" = p."id"
         AND l."_locale" = 'en'
         AND l."${column}" IS NULL
         AND p."${column}" IS NOT NULL;
    `)

    // 3. `ar` takes the same value, because that is literally what the Arabic
    //    page serves today. Leaving it NULL would 404 every existing /ar URL —
    //    query fallback is not a thing (see the header).
    statements.push(`
      UPDATE "${locales}" l
         SET "${column}" = e."${column}"
        FROM "${locales}" e
       WHERE e."_parent_id" = l."_parent_id"
         AND e."_locale" = 'en'
         AND l."_locale" = 'ar'
         AND l."${column}" IS NULL
         AND e."${column}" IS NOT NULL;
    `)

    // 4. Retire the parent column and its global unique index. The drop must
    //    come first — the replacement below reuses the index name.
    statements.push(`DROP INDEX IF EXISTS "${parent}_${column}_idx";`)
    statements.push(`ALTER TABLE "${parent}" DROP COLUMN IF EXISTS "${column}";`)

    // 5. Uniqueness is now per locale: the same slug in `en` and `ar` is the
    //    normal case, and only a repeat *within* one locale is an error.
    statements.push(
      `CREATE UNIQUE INDEX IF NOT EXISTS "${parent}_${column}_idx" ON "${locales}" ("${column}", "_locale");`,
    )
  }

  return statements
}

export function downStatements(): string[] {
  const statements: string[] = []

  for (const { parent, column, notNull } of LOCALIZE_SLUGS) {
    const locales = localesTable(parent)

    // 1. The parent column comes back, nullable first so the backfill can land.
    statements.push(`ALTER TABLE "${parent}" ADD COLUMN IF NOT EXISTS "${column}" varchar;`)

    // 2. `en` is the canonical value; `ar` is a translation of it and must not
    //    win a collision with the original English slug.
    statements.push(`
      UPDATE "${parent}" p
         SET "${column}" = l."${column}"
        FROM "${locales}" l
       WHERE l."_parent_id" = p."id"
         AND l."_locale" = 'en'
         AND l."${column}" IS NOT NULL
         AND p."${column}" IS NULL;
    `)

    // 3. The locale storage for this column goes away.
    statements.push(`DROP INDEX IF EXISTS "${parent}_${column}_idx";`)
    statements.push(`ALTER TABLE "${locales}" DROP COLUMN IF EXISTS "${column}";`)

    // 4. Restore what the parent table had: a global unique index, and `NOT NULL`
    //    for the three that were `required: true` before this migration.
    statements.push(
      `CREATE UNIQUE INDEX IF NOT EXISTS "${parent}_${column}_idx" ON "${parent}" ("${column}");`,
    )
    if (notNull) statements.push(setNotNullIfClean(parent, column))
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
