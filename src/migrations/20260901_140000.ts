import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * The SEO plugin (configured in src/payload.config.ts) injects a localized
 * `meta: { title, description, image }` group onto the `properties`, `projects`,
 * `developers`, and `locations` collections. All three meta fields are
 * `localized: true`, so they live on each collection's `*_locales` table — not
 * the base table.
 *
 * Adding `'locations'` to the plugin's `collections` list without applying a
 * migration surfaces runtime errors like:
 *
 *   Failed query: ... left join lateral (select coalesce(json_agg(json_build_array(
 *     "locations__locales"."name", "locations__locales"."description",
 *     "locations__locales"."meta_title", "locations__locales"."meta_description",
 *     "locations__locales"."_locale")), '[]'::json) as "data" ...
 *
 * because `meta_title` / `meta_description` columns don't exist on
 * `locations_locales` yet.
 *
 * This migration is idempotent: it only adds the columns if they are missing,
 * so it is safe to run on databases where the plugin has previously been
 * enabled for a subset of these collections (e.g. the dev DB where
 * `properties` / `projects` / `developers` already had `meta` in the plugin
 * config but the columns were never migrated).
 *
 * ⚠️ The constraint check must be emitted with `sql.raw` and inlined literals.
 * Postgres cannot bind parameters (`$1`) inside a `DO $$ ... $$` block — doing
 * so fails with `bind message supplies 2 parameters, but prepared statement ""
 * requires 0`, which aborts `payload migrate` on a fresh database. `TABLES` is
 * a hardcoded constant, so inlining is safe here.
 */
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  const tables = ['properties_locales', 'projects_locales', 'developers_locales', 'locations_locales']
  for (const table of tables) {
    await db.execute(
      sql`ALTER TABLE "public".${sql.raw(table)} ADD COLUMN IF NOT EXISTS "meta_title" varchar;`,
    )
    await db.execute(
      sql`ALTER TABLE "public".${sql.raw(table)} ADD COLUMN IF NOT EXISTS "meta_description" varchar;`,
    )
    await db.execute(
      sql`ALTER TABLE "public".${sql.raw(table)} ADD COLUMN IF NOT EXISTS "meta_image_id" integer;`,
    )
    await db.execute(
      sql.raw(`DO $$
       BEGIN
         IF NOT EXISTS (
           SELECT 1 FROM pg_constraint c
           JOIN pg_class t ON t.oid = c.conrelid
           WHERE c.conname = '${table}_meta_image_id_fk'
             AND t.relname = '${table}'
         ) THEN
           ALTER TABLE "public"."${table}"
             ADD CONSTRAINT "${table}_meta_image_id_fk"
             FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id")
             ON DELETE set null ON UPDATE no action;
         END IF;
       END $$;`),
    )
  }
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  const tables = ['properties_locales', 'projects_locales', 'developers_locales', 'locations_locales']
  for (const table of tables) {
    await db.execute(
      sql`ALTER TABLE "public".${sql.raw(table)} DROP CONSTRAINT IF EXISTS ${sql.raw(table + '_meta_image_id_fk')};`,
    )
    await db.execute(
      sql`ALTER TABLE "public".${sql.raw(table)} DROP COLUMN IF EXISTS "meta_image_id";`,
    )
    await db.execute(
      sql`ALTER TABLE "public".${sql.raw(table)} DROP COLUMN IF EXISTS "meta_description";`,
    )
    await db.execute(
      sql`ALTER TABLE "public".${sql.raw(table)} DROP COLUMN IF EXISTS "meta_title";`,
    )
  }
}
