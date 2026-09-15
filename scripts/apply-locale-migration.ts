/**
 * Applies the locale migration to a **drizzle-push managed** database.
 *
 * Why this exists: `payload_migrations` in the dev database holds a single
 * `dev` / batch `-1` row, which is Payload's marker for "this schema came from
 * drizzle push, not from the migration chain". Running `payload migrate` there
 * would try to replay all 24 migrations from scratch and fail, because their
 * effects are already present. Production, by contrast, is migration-managed
 * and should use `payload migrate` normally.
 *
 * So this script runs the exact same statements as
 * `src/migrations/20260915_130500_add_content_locale_tables.ts`, via `pg`,
 * without touching the migration bookkeeping.
 *
 * Usage
 *   npx tsx scripts/apply-locale-migration.ts --dry-run    # print, change nothing
 *   npx tsx scripts/apply-locale-migration.ts              # back up, then apply
 *   npx tsx scripts/apply-locale-migration.ts --rollback   # restore data + drop
 *
 * Every statement is idempotent, so re-running is safe.
 */
import 'dotenv/config'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { Client } from 'pg'
import { downStatements, upStatements } from '../src/migrations/20260915_130500_add_content_locale_tables'

/** Every table this migration reads from or writes to. */
const AFFECTED_TABLES = [
  'developers',
  'developers_locales',
  'projects',
  'projects_locales',
  'projects_custom_highlights',
  'projects_milestones',
  'projects_floor_plans',
  'properties',
  'properties_locales',
  'properties_property_media',
  'properties_property_media_locales',
  'properties_videos',
  'properties_floor_plans',
]

/** Tables whose row count must be unchanged by the migration. */
const COUNT_CHECKS = [
  'developers',
  'projects',
  'properties',
  'projects_custom_highlights',
  'properties_property_media',
]

const dryRun = process.argv.includes('--dry-run')
const rollback = process.argv.includes('--rollback')

async function tableExists(client: Client, table: string): Promise<boolean> {
  const { rows } = await client.query(
    `SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name=$1`,
    [table],
  )
  return rows.length > 0
}

async function snapshot(client: Client, label: string): Promise<string> {
  const dir = join('.workbuddy-ai', 'backups', label)
  mkdirSync(dir, { recursive: true })

  let total = 0
  for (const table of AFFECTED_TABLES) {
    if (!(await tableExists(client, table))) continue
    const { rows } = await client.query(`SELECT * FROM "${table}"`)
    writeFileSync(join(dir, `${table}.json`), JSON.stringify(rows, null, 2), 'utf8')
    total += rows.length
    console.log(`    ${String(rows.length).padStart(5)} rows  ${table}`)
  }
  console.log(`  backup written to ${dir} (${total} rows total)`)
  return dir
}

async function counts(client: Client): Promise<Record<string, number>> {
  const out: Record<string, number> = {}
  for (const table of COUNT_CHECKS) {
    if (!(await tableExists(client, table))) continue
    const { rows } = await client.query(`SELECT count(*)::int c FROM "${table}"`)
    out[table] = rows[0].c
  }
  return out
}

async function main() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL || process.env.DATABASE_URI,
  })
  await client.connect()

  try {
    const statements = rollback ? downStatements() : upStatements()

    if (dryRun) {
      console.log(`--- DRY RUN: ${statements.length} statements (${rollback ? 'down' : 'up'}) ---\n`)
      statements.forEach((s, i) => console.log(`[${i + 1}]${s}`))
      return
    }

    const label = new Date().toISOString().replace(/[:.]/g, '-')
    console.log(`--- backup (${label}) ---`)
    const dir = await snapshot(client, label)

    const before = await counts(client)
    console.log('\n--- before ---')
    console.log('   ', JSON.stringify(before))

    console.log(`\n--- applying ${statements.length} statements (${rollback ? 'down' : 'up'}) ---`)
    await client.query('BEGIN')
    try {
      for (let i = 0; i < statements.length; i++) {
        await client.query(statements[i])
      }
      await client.query('COMMIT')
      console.log('  committed')
    } catch (err) {
      await client.query('ROLLBACK')
      console.error('  ROLLED BACK —', (err as Error).message)
      console.error(`  nothing was changed; backup is at ${dir}`)
      process.exitCode = 1
      return
    }

    const after = await counts(client)
    console.log('\n--- after ---')
    console.log('   ', JSON.stringify(after))

    const drifted = COUNT_CHECKS.filter((t) => before[t] !== undefined && before[t] !== after[t])
    if (drifted.length) {
      console.error(`\n  ROW COUNT CHANGED in: ${drifted.join(', ')} — investigate before continuing`)
      process.exitCode = 1
    } else {
      console.log('\n  row counts unchanged')
    }
  } finally {
    await client.end().catch(() => {})
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
