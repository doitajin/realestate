import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Add light/dark logo upload columns to `site-settings` (Logo (light mode) /
 * Logo (dark mode) in src/globals/SiteSettings.ts). Nullable integer FKs to
 * media, ON DELETE set null — mirroring logo_id.
 */
const COLUMNS = ['logo_light_id', 'logo_dark_id']

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql.raw(`ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "logo_light_id" integer;`))
  await db.execute(sql.raw(`ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "logo_dark_id" integer;`))
  for (const col of COLUMNS) {
    const base = col.replace(/_id$/, '')
    await db.execute(
      sql.raw(`DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'site_settings_${col}_media_id_fk') THEN
          ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_${col}_media_id_fk"
            FOREIGN KEY ("${col}") REFERENCES "public"."media"("id")
            ON DELETE set null ON UPDATE no action;
        END IF;
      END $$;`),
    )
    await db.execute(
      sql.raw(`CREATE INDEX IF NOT EXISTS "site_settings_${base}_idx" ON "site_settings" USING btree ("${col}");`),
    )
  }
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  for (const col of COLUMNS) {
    await db.execute(sql.raw(`ALTER TABLE "site_settings" DROP CONSTRAINT IF EXISTS "site_settings_${col}_media_id_fk";`))
    await db.execute(sql.raw(`DROP INDEX IF EXISTS "site_settings_${col.replace(/_id$/, '')}_idx";`))
    await db.execute(sql.raw(`ALTER TABLE "site_settings" DROP COLUMN IF EXISTS "${col}";`))
  }
}
