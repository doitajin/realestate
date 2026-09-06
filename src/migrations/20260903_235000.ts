import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Add the `icon` column to the `socialLinks` array rows (`site_settings_social_links`).
 * Stores the Font Awesome registry key picked via the IconPicker admin field.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql.raw(`ALTER TABLE "site_settings_social_links" ADD COLUMN IF NOT EXISTS "icon" varchar;`))
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql.raw(`ALTER TABLE "site_settings_social_links" DROP COLUMN IF EXISTS "icon";`))
}
