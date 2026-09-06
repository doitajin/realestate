/**
 * Runs (and records) one or more migrations from src/migrations/ against the
 * live database.
 *
 *   npx tsx scripts/apply-migration.ts 20260903_230000
 *   npx tsx scripts/apply-migration.ts 20260903_230000 20260903_231500
 *   npx tsx scripts/apply-migration.ts --record-only 20260816_215946 ...
 *
 * Why not `payload migrate`: this database has been maintained with
 * PAYLOAD_DB_PUSH, so `payload_migrations` only ever held the `dev` marker.
 * Every real migration on disk therefore shows up as "pending" and
 * `payload migrate` would replay them all from the top against an existing
 * schema. This script applies exactly the migrations you name.
 *
 * `--record-only` skips the DDL and just writes the row into
 * payload_migrations. Use it to baseline migrations whose effect is already
 * present in the schema (they were applied by push, not by a migration).
 *
 * Recording uses a positive batch number (read from the live DB via
 * `getMigrations`, falling back to 1). IMPORTANT: Payload's `getMigrations`
 * (used by `migrate` / `migrate:status`) EXCLUDES rows with `batch = -1`, so
 * recording with -1 would be invisible to Payload — the migration would still
 * show as "not run". A positive batch is what makes `migrate:status` reflect
 * reality.
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import configPromise from '../src/payload.config.js'

const args = process.argv.slice(2)
const recordOnly = args.includes('--record-only')
const names = args.filter((a) => !a.startsWith('--'))

if (names.length === 0) {
  console.error(
    'Usage: npx tsx scripts/apply-migration.ts [--record-only] <migration-name> [...]\n' +
      'Example: npx tsx scripts/apply-migration.ts 20260903_230000',
  )
  process.exit(1)
}

async function main() {
  const payload = await getPayload({ config: configPromise })
  const adapter: any = payload.db
  const pool = adapter.pool

  const already = await pool.query('SELECT name FROM payload_migrations')
  const recorded = new Set<string>(already.rows.map((r: any) => r.name))

  // Determine the batch number to record with. Payload's getMigrations excludes
  // batch = -1, so we must use a positive batch or migrate:status won't see it.
  // The first real `migrate` run assigns every migration in one batch, so the
  // natural baseline batch is 1. If rows already exist with a positive batch,
  // reuse the highest one.
  const existing = await pool.query(
    'SELECT COALESCE(MAX(batch), 0)::int AS max FROM payload_migrations WHERE batch <> -1',
  )
  const baseBatch = Math.max(1, (existing.rows[0]?.max ?? 0) || 1)

  let failed = 0
  for (const name of names) {
    if (recorded.has(name)) {
      console.log(`  SKIP  ${name} — already recorded`)
      continue
    }

    if (recordOnly) {
      console.log(`  RECORD-ONLY ${name}`)
    } else {
      let mod: any
      try {
        mod = await import(`../src/migrations/${name}.js`)
      } catch (e: any) {
        console.error(`  FAIL  ${name} — cannot import: ${e?.message}`)
        failed++
        continue
      }
      if (typeof mod.up !== 'function') {
        console.error(`  FAIL  ${name} — no up() export`)
        failed++
        continue
      }
      console.log(`  APPLY ${name}`)
      await mod.up({ db: adapter.drizzle, payload, req: {} })
      console.log(`         up() completed`)
    }

    // No unique constraint on payload_migrations.name. Use WHERE NOT EXISTS and
    // cast $1::varchar (otherwise Postgres raises 42P08). Positive batch so
    // getMigrations / migrate:status recognize this as applied.
    await pool.query(
      `INSERT INTO payload_migrations (name, batch)
       SELECT $1::varchar, $2::int
       WHERE NOT EXISTS (
         SELECT 1 FROM payload_migrations WHERE name = $1::varchar
       )`,
      [name, baseBatch],
    )
    recorded.add(name)
  }

  console.log('\n=== payload_migrations ===')
  const final = await pool.query('SELECT name, batch FROM payload_migrations ORDER BY name')
  for (const r of final.rows) console.log(`  ${r.name} (batch ${r.batch})`)

  await pool?.end?.()
  process.exit(failed > 0 ? 1 : 0)
}

main().catch((e) => {
  console.error('FATAL', e)
  process.exit(1)
})
