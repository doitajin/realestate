/**
 * Verifies the i18n backfill before any orphan column is dropped.
 *
 * For every localized field that was copied from a pre-i18n flat column into a
 * `*_locales` table, checks that:
 *   a) no parent row is missing its 'en' locale row, and
 *   b) the locale value is identical to the flat value.
 *
 * Exit code 0 = safe to drop. 1 = do NOT drop.
 */
import { Client } from 'pg'

const c = new Client({
  connectionString: 'postgres://postgres:BBtech%40!2025@127.0.0.1:5432/realestate',
})
await c.connect()

const PAIRS = [
  ['agent_applications', 'agent_applications_locales', ['full_name', 'phone', 'agency', 'location', 'bio', 'review_notes']],
  ['agent_availability', 'agent_availability_locales', ['start_time', 'end_time', 'timezone']],
  ['agents', 'agents_locales', ['name', 'phone']],
  ['developers', 'developers_locales', ['website']],
  ['enquiries', 'enquiries_locales', ['guest_name', 'guest_phone', 'message', 'internal_notes']],
  ['feature_flags', 'feature_flags_locales', ['label', 'description']],
  ['follow_ups', 'follow_ups_locales', ['title', 'notes', 'due_time']],
  ['lead_activities', 'lead_activities_locales', ['summary', 'notes', 'next_action']],
  ['notifications', 'notifications_locales', ['message']],
  ['saved_searches', 'saved_searches_locales', ['name', 'location', 'property_type']],
  ['viewing_requests', 'viewing_requests_locales', ['customer_notes', 'customer_feedback', 'internal_notes', 'next_action']],
  ['media', 'media_locales', ['alt', 'caption']],
]

let problems = 0

console.log('=== A. every parent WITH localized data has an "en" locale row ===')
// Only parents that actually hold a value in one of the localized columns need a
// locale row. Rows with all-NULL localized fields legitimately have none (e.g.
// 34 of 38 media rows have no alt/caption).
for (const [parent, locales, cols] of PAIRS) {
  const hasData = cols.map((col) => `p."${col}" IS NOT NULL`).join(' OR ')
  const r = await c.query(
    `SELECT count(*)::int AS n FROM "${parent}" p
     WHERE (${hasData})
       AND NOT EXISTS (
         SELECT 1 FROM "${locales}" l WHERE l."_parent_id" = p.id AND l."_locale" = 'en'
       )`,
  )
  const n = r.rows[0].n
  if (n > 0) problems++
  console.log(`  ${n === 0 ? 'OK  ' : 'FAIL'} ${locales}: ${n} data-bearing parent(s) without an en row`)
}

console.log('\n=== B. locale value matches the flat value ===')
for (const [parent, locales, cols] of PAIRS) {
  for (const col of cols) {
    const r = await c.query(
      `SELECT count(*)::int AS n FROM "${parent}" p
       JOIN "${locales}" l ON l."_parent_id" = p.id AND l."_locale" = 'en'
       WHERE p."${col}" IS NOT NULL
         AND l."${col}" IS DISTINCT FROM p."${col}"`,
    )
    const n = r.rows[0].n
    if (n > 0) problems++
    console.log(`  ${n === 0 ? 'OK  ' : 'FAIL'} ${locales}.${col}: ${n} mismatch(es)`)
  }
}

console.log('\n=== C. locale rows that hold data (backfill actually landed) ===')
for (const [, locales, cols] of PAIRS) {
  const parts = cols.map((col) => `count("${col}")`).join(' + ')
  const r = await c.query(`SELECT COALESCE(${parts}, 0)::int AS n FROM "${locales}"`)
  console.log(`  ${locales.padEnd(32)} ${r.rows[0].n} populated value(s)`)
}

console.log('\n=== D. SEO meta_image_id leftovers still empty ===')
for (const t of ['properties', 'projects', 'developers', 'locations']) {
  const r = await c.query(
    `SELECT count(*)::int AS n FROM "${t}_locales" WHERE "meta_image_id" IS NOT NULL`,
  )
  const n = r.rows[0].n
  if (n > 0) problems++
  console.log(`  ${n === 0 ? 'OK  ' : 'FAIL'} ${t}_locales.meta_image_id: ${n} row(s) with data`)
}

console.log(
  problems === 0
    ? '\n✅ SAFE TO DROP — every value was copied correctly.'
    : `\n❌ ${problems} problem(s) found — DO NOT DROP.`,
)

await c.end()
process.exit(problems === 0 ? 0 : 1)
