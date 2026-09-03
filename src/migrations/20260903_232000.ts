import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Add the remaining root color columns to `site-settings` so every public
 * `:root` token is operator-editable (secondary/accent/neutral pairs plus the
 * message content colors). All nullable varchar, matching the existing
 * theme_* columns. Empty = falls back to defaults / coupled brand colors.
 */
const COLUMNS = [
  'theme_secondary',
  'theme_secondary_content',
  'theme_accent',
  'theme_accent_content',
  'theme_neutral',
  'theme_neutral_content',
  'theme_success_content',
  'theme_warning_content',
  'theme_error_content',
  'theme_info_content',
]

export async function up({ db }: MigrateUpArgs): Promise<void> {
  const adds = COLUMNS.map((c) => `ADD COLUMN IF NOT EXISTS "${c}" varchar`).join(', ')
  await db.execute(sql.raw(`ALTER TABLE "site_settings" ${adds};`))
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  const drops = COLUMNS.map((c) => `DROP COLUMN IF EXISTS "${c}"`).join(', ')
  await db.execute(sql.raw(`ALTER TABLE "site_settings" ${drops};`))
}
