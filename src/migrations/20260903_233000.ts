import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Add dark-mode color columns to `site-settings` (Dark mode colors
 * collapsible in src/globals/SiteSettings.ts). All nullable varchar, matching
 * the existing theme_* columns. Empty = static dark defaults from
 * DARK_THEME_DEFAULTS.
 */
const COLUMNS = [
  'theme_dark_primary',
  'theme_dark_primary_content',
  'theme_dark_secondary',
  'theme_dark_secondary_content',
  'theme_dark_accent',
  'theme_dark_accent_content',
  'theme_dark_neutral',
  'theme_dark_neutral_content',
  'theme_dark_base100',
  'theme_dark_base200',
  'theme_dark_base300',
  'theme_dark_base_content',
  'theme_dark_success',
  'theme_dark_success_content',
  'theme_dark_warning',
  'theme_dark_warning_content',
  'theme_dark_error',
  'theme_dark_error_content',
  'theme_dark_info',
  'theme_dark_info_content',
]

export async function up({ db }: MigrateUpArgs): Promise<void> {
  const adds = COLUMNS.map((c) => `ADD COLUMN IF NOT EXISTS "${c}" varchar`).join(', ')
  await db.execute(sql.raw(`ALTER TABLE "site_settings" ${adds};`))
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  const drops = COLUMNS.map((c) => `DROP COLUMN IF EXISTS "${c}"`).join(', ')
  await db.execute(sql.raw(`ALTER TABLE "site_settings" ${drops};`))
}
