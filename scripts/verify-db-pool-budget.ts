import 'dotenv/config'
import { Client } from 'pg'
import {
  ASSUMED_INSTANCE_MAX,
  ASSUMED_USABLE_CONNECTIONS,
  DEFAULT_POOL_MAX,
  RESERVED_CONNECTIONS,
  resolvePoolMax,
} from '../src/lib/dbPool'

/**
 * Connection-budget gate.
 *
 * `src/lib/dbPool.ts` encodes a *measured* fact about the managed Postgres
 * instance: `max_connections` minus the slots the app can never take. Those
 * numbers were read from the live server, so they can drift — Aiven re-tunes an
 * instance, or a plan change moves the cap — and the failure is silent until the
 * site starts 500ing again with:
 *
 *   `sorry, too many clients already`                              (53300)
 *   `remaining connection slots are reserved for roles with the SUPERUSER attribute`
 *
 * This script re-derives the budget from the live instance and fails if the
 * constants no longer match, so the drift is caught by a gate instead of by a
 * customer. Read-only: it opens exactly one connection and closes it.
 *
 *   npx tsx scripts/verify-db-pool-budget.ts
 *
 * Exit 0 = the configured pool fits in the room the instance actually has.
 *
 * ## Only `client backend` rows consume `max_connections`
 *
 * An earlier version of this gate counted every row in `pg_stat_activity` and
 * reported 13 platform backends where the truth is 1 — it was adding up
 * `checkpointer`, `background writer`, `walwriter`, `io worker`, `archiver`,
 * `autovacuum launcher`, the TimescaleDB launcher and `pg_cron launcher`. Those are
 * postmaster processes, not client sessions, and they do not hold connection slots.
 * The `backend_type = 'client backend'` filter below is load-bearing.
 */

const url = process.env.DATABASE_URL
if (!url) {
  console.error('FAIL: DATABASE_URL is not set — cannot verify the connection budget.')
  process.exit(1)
}

const client = new Client({ connectionString: url, ssl: { rejectUnauthorized: false } })

let failed = false

function report(ok: boolean, label: string, detail: string) {
  console.log(`${ok ? '  ok  ' : ' FAIL '} ${label.padEnd(40)} ${detail}`)
  if (!ok) failed = true
}

try {
  await client.connect()

  const scalar = async (sql: string): Promise<number> => {
    const { rows } = await client.query<{ n: number }>(sql)
    return Number(rows[0]?.n)
  }

  const maxConn = await scalar(
    `select setting::int as n from pg_settings where name = 'max_connections'`,
  )
  const suReserved = await scalar(
    `select setting::int as n from pg_settings where name = 'superuser_reserved_connections'`,
  )
  // CLIENT backends only — background processes do not hold a slot.
  const platformClients = await scalar(`
    select count(*)::int as n from pg_stat_activity
    where backend_type = 'client backend'
      and (usename = 'postgres' or usename is null)
  `)

  const usable = maxConn - suReserved - platformClients
  const configured = resolvePoolMax()
  const instances = Number(process.env.DB_INSTANCE_COUNT ?? 1)
  const peakDemand = configured * instances

  console.log('Connection budget (live instance)')
  console.log(`  max_connections ................. ${maxConn}`)
  console.log(`  superuser_reserved_connections .. ${suReserved}`)
  console.log(`  platform client backends ........ ${platformClients}`)
  console.log(`  => usable by the app ............ ${usable}`)
  console.log('')
  console.log('Configured')
  console.log(`  resolvePoolMax() ................ ${configured}`)
  console.log(`  DB_INSTANCE_COUNT ............... ${instances}`)
  console.log(`  peak demand (pool x instances) .. ${peakDemand}`)
  console.log('')

  report(
    maxConn === ASSUMED_INSTANCE_MAX,
    'instance cap matches the measured one',
    maxConn === ASSUMED_INSTANCE_MAX
      ? `${maxConn}`
      : `${maxConn} (dbPool.ts assumes ${ASSUMED_INSTANCE_MAX} — re-measure the reserve)`,
  )

  const measuredReserve = suReserved + platformClients
  report(
    RESERVED_CONNECTIONS === measuredReserve,
    'reserved slots match reality',
    `configured ${RESERVED_CONNECTIONS}, measured ${measuredReserve}`,
  )

  report(
    usable === ASSUMED_USABLE_CONNECTIONS,
    'usable budget matches reality',
    `configured ${ASSUMED_USABLE_CONNECTIONS}, measured ${usable}`,
  )

  report(
    peakDemand <= usable,
    'pool fits in the usable room',
    `${peakDemand} <= ${usable}${
      peakDemand <= usable ? '' : '  → OVER-COMMITTED, raise DB_INSTANCE_COUNT'
    }`,
  )

  report(DEFAULT_POOL_MAX <= usable, 'default pool fits without env vars', `${DEFAULT_POOL_MAX} <= ${usable}`)
} catch (err) {
  console.error(`FAIL: could not read the instance budget — ${(err as Error).message}`)
  failed = true
} finally {
  await client.end().catch(() => {})
}

if (failed) {
  console.error('\nFAIL: the connection budget in src/lib/dbPool.ts is stale. Re-measure and update it.')
  process.exit(1)
}
console.log('\nPASS: the configured pool fits the instance budget.')
