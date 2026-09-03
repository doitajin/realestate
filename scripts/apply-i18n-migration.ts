/**
 * Applies migration 20260903_223000 (i18n locale tables + backfill) directly to
 * the live database.
 *
 * Why not `payload migrate`: `payload_migrations` has only the `dev` row, so the
 * 8 real migrations sitting in src/migrations/ are all recorded as pending.
 * Running `payload migrate` would replay them from the top against a schema that
 * already exists (this DB has been maintained with PAYLOAD_DB_PUSH). So we run
 * just this one migration and record it.
 *
 * The migration is fully idempotent, so this is safe to re-run.
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import configPromise from '../src/payload.config.js'
import { up } from '../src/migrations/20260903_223000.js'

const MIGRATION_NAME = '20260903_223000'

// Localized fields declared `required: true` → their locale column is NOT NULL.
// The backfill copies from the parent, so a NULL here would abort the INSERT.
const REQUIRED_CHECKS: Array<[string, string]> = [
  ['enquiries', 'message'],
  ['agent_applications', 'full_name'],
  ['saved_searches', 'name'],
  ['lead_activities', 'summary'],
  ['follow_ups', 'title'],
  ['agents', 'name'],
]

async function main() {
  const payload = await getPayload({ config: configPromise })
  const adapter: any = payload.db
  const pool = adapter.pool

  console.log('=== PRE-FLIGHT: required localized values must have no NULLs ===')
  let blocked = false
  for (const [table, col] of REQUIRED_CHECKS) {
    const total = await pool.query(`SELECT count(*)::int AS n FROM "${table}"`)
    const filled = await pool.query(
      `SELECT count(*)::int AS n FROM "${table}" WHERE "${col}" IS NOT NULL`,
    )
    const t = total.rows[0].n
    const f = filled.rows[0].n
    const ok = t === f
    if (!ok) blocked = true
    console.log(
      `  ${ok ? 'OK  ' : 'FAIL'} ${table}.${col}: ${f}/${t} rows populated`,
    )
  }
  if (blocked) {
    console.log(
      '\nABORTED — a required localized field has NULL values. Fill them in first.',
    )
    process.exit(1)
  }

  console.log(`\n=== APPLYING ${MIGRATION_NAME} ===`)
  await up({ db: adapter.drizzle, payload, req: {} } as any)
  console.log('  migration up() completed')

  await pool.query(
    `INSERT INTO payload_migrations (name, batch)
     SELECT $1::varchar, -1
     WHERE NOT EXISTS (SELECT 1 FROM payload_migrations WHERE name = $1::varchar)`,
    [MIGRATION_NAME],
  )
  console.log('  recorded in payload_migrations')

  console.log('\n=== VERIFY: localized values now present ===')
  const checks: Array<[string, string, number]> = [
    ['agents_locales', 'name', 9],
    ['agents_locales', 'phone', 9],
    ['developers_locales', 'website', 3],
    ['enquiries_locales', 'message', 4],
    ['notifications_locales', 'message', 16],
    ['agent_applications_locales', 'full_name', 6],
    ['lead_activities_locales', 'summary', 2],
    ['follow_ups_locales', 'title', 1],
    ['saved_searches_locales', 'name', 1],
    ['viewing_requests_locales', 'customer_notes', 1],
    ['agent_availability_locales', 'timezone', 1],
    ['feature_flags_locales', 'label', 1],
    ['media_locales', 'alt', 4],
  ]
  let bad = 0
  for (const [table, col, expected] of checks) {
    const r = await pool.query(
      `SELECT count(*)::int AS n FROM "${table}" WHERE "${col}" IS NOT NULL`,
    )
    const n = r.rows[0].n
    const ok = n === expected
    if (!ok) bad++
    console.log(`  ${ok ? 'OK  ' : 'WARN'} ${table}.${col}: ${n} (expected ${expected})`)
  }

  console.log('\n=== VERIFY: every collection loads ===')
  const slugs = (payload.config.collections ?? []).map((c: any) => c.slug)
  let fail = 0
  for (const slug of slugs) {
    try {
      await payload.find({ collection: slug as any, limit: 1, depth: 0 })
      console.log(`  OK   ${slug}`)
    } catch (e: any) {
      fail++
      console.log(`  FAIL ${slug}: ${e?.message?.split('\n')[0]?.slice(0, 90)}`)
    }
  }

  console.log(
    `\n=== DONE — ${slugs.length - fail}/${slugs.length} collections load, ${bad} backfill mismatch(es) ===`,
  )

  await pool?.end?.()
  process.exit(0)
}

main().catch((e) => {
  console.error('FATAL', e)
  process.exit(1)
})
