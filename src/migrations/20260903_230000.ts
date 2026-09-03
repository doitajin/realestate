import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Drop the pre-i18n flat columns that were orphaned by the localization rollout.
 *
 * These columns held the values that migration 20260903_223000 copied into the
 * `*_locales` tables. Run `scripts/verify-backfill.mjs` first — it confirms every
 * single value landed correctly (it checks all 34 localized fields and the SEO
 * leftovers). Only run this migration once that reports SAFE TO DROP.
 *
 * ⚠️ `down()` recreates the columns but CANNOT restore the data. The only way
 * back is the backup taken before 20260903_223000:
 *   backups/realestate-2026-09-03-pre-i18n.dump
 *
 * Two groups:
 *  1. Flat columns superseded by a `*_locales` column of the same name.
 *  2. `meta_image_id` on four `*_locales` tables — SEO-plugin leftovers from when
 *     `meta.image` used to be localized. Verified 0 rows of data in all four.
 */

const ORPHAN_FLAT_COLUMNS: Array<{ table: string; type: string; columns: string[] }> = [
  { table: 'agent_applications', type: 'varchar', columns: ['agency', 'bio', 'full_name', 'location', 'phone', 'review_notes'] },
  { table: 'agent_availability', type: 'varchar', columns: ['end_time', 'start_time', 'timezone'] },
  { table: 'agents', type: 'varchar', columns: ['name', 'phone'] },
  { table: 'developers', type: 'varchar', columns: ['website'] },
  { table: 'enquiries', type: 'varchar', columns: ['guest_name', 'guest_phone', 'internal_notes', 'message'] },
  { table: 'feature_flags', type: 'varchar', columns: ['description', 'label'] },
  { table: 'follow_ups', type: 'varchar', columns: ['due_time', 'notes', 'title'] },
  { table: 'lead_activities', type: 'varchar', columns: ['next_action', 'notes', 'summary'] },
  { table: 'notifications', type: 'varchar', columns: ['message'] },
  { table: 'saved_searches', type: 'varchar', columns: ['location', 'name', 'property_type'] },
  { table: 'viewing_requests', type: 'varchar', columns: ['customer_feedback', 'customer_notes', 'internal_notes', 'next_action'] },
  { table: 'media', type: 'varchar', columns: ['alt', 'caption'] },
]

const ORPHAN_LOCALE_COLUMNS: Array<{ table: string; type: string; columns: string[] }> = [
  { table: 'properties_locales', type: 'integer', columns: ['meta_image_id'] },
  { table: 'projects_locales', type: 'integer', columns: ['meta_image_id'] },
  { table: 'developers_locales', type: 'integer', columns: ['meta_image_id'] },
  { table: 'locations_locales', type: 'integer', columns: ['meta_image_id'] },
]

export async function up({ db }: MigrateUpArgs): Promise<void> {
  for (const { table, columns } of [
    ...ORPHAN_FLAT_COLUMNS,
    ...ORPHAN_LOCALE_COLUMNS,
  ]) {
    const drops = columns.map((c) => `DROP COLUMN IF EXISTS "${c}"`).join(', ')
    await db.execute(sql.raw(`ALTER TABLE "${table}" ${drops};`))
  }
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  // Structure only — the data is gone. Restore from the pre-i18n backup instead.
  for (const { table, type, columns } of [
    ...ORPHAN_FLAT_COLUMNS,
    ...ORPHAN_LOCALE_COLUMNS,
  ]) {
    const adds = columns.map((c) => `ADD COLUMN IF NOT EXISTS "${c}" ${type}`).join(', ')
    await db.execute(sql.raw(`ALTER TABLE "${table}" ${adds};`))
  }
}
