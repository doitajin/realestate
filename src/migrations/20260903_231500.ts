import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Add the `pwa_icon_id` upload column to `site-settings` (PWA Install Icon,
 * added to src/globals/SiteSettings.ts). Without it every site-settings read
 * fails with `column site_settings.pwa_icon_id does not exist`, which 500s
 * GET /api/globals/site-settings and shows "Nothing found" in the admin UI.
 *
 * Mirrors the existing logo_id / favicon_id columns (nullable integer FK to
 * media, ON DELETE set null) plus the btree index.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql.raw(`ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "pwa_icon_id" integer;`))
  await db.execute(
    sql.raw(
      `DO $$ BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'site_settings_pwa_icon_id_media_id_fk'
        ) THEN
          ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_pwa_icon_id_media_id_fk"
            FOREIGN KEY ("pwa_icon_id") REFERENCES "public"."media"("id")
            ON DELETE set null ON UPDATE no action;
        END IF;
      END $$;`,
    ),
  )
  await db.execute(
    sql.raw(`CREATE INDEX IF NOT EXISTS "site_settings_pwa_icon_idx" ON "site_settings" USING btree ("pwa_icon_id");`),
  )
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql.raw(`ALTER TABLE "site_settings" DROP CONSTRAINT IF EXISTS "site_settings_pwa_icon_id_media_id_fk";`))
  await db.execute(sql.raw(`DROP INDEX IF EXISTS "site_settings_pwa_icon_idx";`))
  await db.execute(sql.raw(`ALTER TABLE "site_settings" DROP COLUMN IF EXISTS "pwa_icon_id";`))
}
