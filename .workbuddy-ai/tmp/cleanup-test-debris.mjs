/**
 * One-off cleanup of integration-test debris in the dev database.
 *
 * `tests/int/reviews.int.spec.ts` used to write `{ en: … }` objects into
 * `localized` fields, which the local API JSON-stringified into the `en` locale
 * row, and its `afterAll` swallowed every delete failure — so eleven runs left
 * `it-rev-*` rows behind, four of them with corrupted names that the admin
 * rendered as raw JSON.
 *
 * Rows are located by the suite's own unique marker (never by hard-coded id), the
 * whole affected set is backed up first, and the script refuses to delete while
 * any unexpected table still references a row.
 *
 * Usage: node cleanup-test-debris.mjs [--apply]
 */
import pg from 'pg'
import fs from 'node:fs'
import path from 'node:path'

const APPLY = process.argv.includes('--apply')
const MARKER = 'it-rev-%'

const url = fs.readFileSync(new URL('../../.env', import.meta.url), 'utf8')
  .split(/\r?\n/).find((l) => l.startsWith('DATABASE_URL=')).slice('DATABASE_URL='.length).trim()
const client = new pg.Client({ connectionString: url })
await client.connect()

const ids = (rows) => rows.map((r) => r.id)
const q = (sql, params) => client.query(sql, params)

const testTypes = ids((await q(`select id from property_types where slug like $1`, [`type-${MARKER}`])).rows)
const testLocations = ids((await q(`select id from locations where slug like $1`, [`loc-${MARKER}`])).rows)
const testProperties = ids((await q(`select id from properties where slug like $1`, [`rev-${MARKER}`])).rows)
const testUsers = ids((await q(`select id from users where email like $1`, [`%${MARKER}`])).rows)

console.log('marker:', MARKER)
console.log('  property_types :', testTypes.length, testTypes.join(','))
console.log('  locations      :', testLocations.length, testLocations.join(','))
console.log('  properties     :', testProperties.length, testProperties.join(','))
console.log('  users          :', testUsers.length, testUsers.join(','))

const testEnquiries = ids(
  (await q(
    `select id from enquiries
      where property_id = any($1::int[]) or customer_id = any($2::int[])`,
    [testProperties, testUsers],
  )).rows,
)
console.log('  enquiries      :', testEnquiries.length, testEnquiries.join(','))

// Refuse to proceed if anything outside the expected set still points at a row.
const unexpected = []
for (const [table, column, refIds] of [
  ['favorites', 'property_id', testProperties],
  ['viewing_requests', 'property_id', testProperties],
  ['reviews', 'property_id', testProperties],
  ['projects', 'location_id', testLocations],
  ['property_subtypes', 'parent_type_id', testTypes],
]) {
  if (!refIds.length) continue
  const r = await q(`select count(*)::int n from ${table} where ${column} = any($1::int[])`, [refIds])
  if (r.rows[0].n) unexpected.push(`${table}.${column} → ${r.rows[0].n}`)
}
if (unexpected.length) {
  console.error('\nABORT — unexpected references found:', unexpected.join(', '))
  await client.end()
  process.exit(2)
}

const stamp = new Date().toISOString().replace(/[:.]/g, '-')
const backupDir = path.join(process.cwd(), '.workbuddy-ai', 'backups', `test-debris-${stamp}`)
const backup = {}
const collect = async (table, where, params) => {
  backup[table] = (await q(`select * from ${table} where ${where}`, params)).rows
}
await collect('users', `email like $1`, [`%${MARKER}`])
await collect('enquiries', `property_id = any($1::int[]) or customer_id = any($2::int[])`, [testProperties, testUsers])
await collect('properties', `slug like $1`, [`rev-${MARKER}`])
await collect('locations', `slug like $1`, [`loc-${MARKER}`])
await collect('property_types', `slug like $1`, [`type-${MARKER}`])
// Locale rows go too — back them up for completeness.
for (const [t, col, refIds] of [
  ['properties_locales', '_parent_id', testProperties],
  ['locations_locales', '_parent_id', testLocations],
  ['property_types_locales', '_parent_id', testTypes],
  ['enquiries_locales', '_parent_id', testEnquiries],
]) {
  if (refIds.length) backup[t] = (await q(`select * from ${t} where ${col} = any($1::int[])`, [refIds])).rows
}

if (!APPLY) {
  console.log('\n[dry-run] would delete:', Object.entries(backup).map(([t, r]) => `${t}=${r.length}`).join(' '))
  console.log('re-run with --apply to delete.')
  await client.end()
  process.exit(0)
}

fs.mkdirSync(backupDir, { recursive: true })
fs.writeFileSync(path.join(backupDir, 'rows.json'), JSON.stringify(backup, null, 2))
console.log('\nbackup:', backupDir)

// FK-safe order: dependents first.
const steps = [
  ['enquiries', `property_id = any($1::int[]) or customer_id = any($2::int[])`, [testProperties, testUsers]],
  ['users', `email like $1`, [`%${MARKER}`]],
  ['properties', `slug like $1`, [`rev-${MARKER}`]],
  ['locations', `slug like $1`, [`loc-${MARKER}`]],
  ['property_types', `slug like $1`, [`type-${MARKER}`]],
]
for (const [table, where, params] of steps) {
  const r = await q(`delete from ${table} where ${where}`, params)
  console.log(`  deleted ${r.rowCount} from ${table}`)
}

// Confirm nothing is left.
for (const [table, where, params] of [
  ['users', `email like $1`, [`%${MARKER}`]],
  ['properties', `slug like $1`, [`rev-${MARKER}`]],
  ['locations', `slug like $1`, [`loc-${MARKER}`]],
  ['property_types', `slug like $1`, [`type-${MARKER}`]],
]) {
  const r = await q(`select count(*)::int n from ${table} where ${where}`, params)
  if (r.rows[0].n) console.error(`  ! ${table} still has ${r.rows[0].n}`)
}
const orphans = await q(`select count(*)::int n from locations_locales where name like '{%'`)
console.log('remaining corrupted location names:', orphans.rows[0].n)

await client.end()
