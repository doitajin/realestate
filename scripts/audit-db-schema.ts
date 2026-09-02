/**
 * Audits the live Postgres schema against the Payload CMS config.
 *
 * Loads the real payload.config.ts (so every plugin-injected field is included),
 * asks the postgres adapter for the Drizzle schema Payload *expects*, then diffs
 * that against information_schema for the live database.
 *
 * Read-only: never writes, never pushes, never migrates.
 */
import 'dotenv/config'
import { getTableColumns, getTableName, is } from 'drizzle-orm'
import { PgTable } from 'drizzle-orm/pg-core'
import { getPayload } from 'payload'
import configPromise from '../src/payload.config.js'

type Expected = Map<string, Set<string>> // tableName -> column names

async function main() {
  const payload = await getPayload({ config: configPromise })

  const db: any = payload.db
  console.log('db adapter keys:', Object.keys(db).join(', '))
  const tables: Record<string, unknown> = db?.tables ?? {}
  console.log('drizzle tables:', Object.keys(tables).length)

  const expected: Expected = new Map()
  for (const [key, value] of Object.entries(tables)) {
    if (!is(value, PgTable)) continue
    const tableName = getTableName(value as PgTable)
    const cols = getTableColumns(value as PgTable)
    expected.set(tableName, new Set(Object.values(cols).map((c: any) => c.name)))
  }

  // ── Live DB ────────────────────────────────────────────────
  const res = await db.pool.query(
    `SELECT table_name, column_name
       FROM information_schema.columns
      WHERE table_schema = 'public'
      ORDER BY table_name, ordinal_position`,
  )
  const live: Expected = new Map()
  for (const r of res.rows as Array<{ table_name: string; column_name: string }>) {
    if (!live.has(r.table_name)) live.set(r.table_name, new Set())
    live.get(r.table_name)!.add(r.column_name)
  }

  // ── Diff ───────────────────────────────────────────────────
  const missingTables: string[] = []
  const missingCols: Array<[string, string[]]> = []
  const extraCols: Array<[string, string[]]> = []
  const ok: string[] = []

  for (const [table, cols] of [...expected].sort()) {
    if (!live.has(table)) {
      missingTables.push(table)
      continue
    }
    const liveCols = live.get(table)!
    const miss = [...cols].filter((c) => !liveCols.has(c)).sort()
    // id/order columns that live only in the config are still drift; report both ways
    const extra = [...liveCols].filter((c) => !cols.has(c)).sort()
    if (miss.length) missingCols.push([table, miss])
    if (extra.length) extraCols.push([table, extra])
    if (!miss.length && !extra.length) ok.push(`${table} (${cols.size} cols)`)
  }

  const orphanTables = [...live.keys()].filter((t) => !expected.has(t)).sort()

  const line = (s: string) => console.log(s)
  line('\n==========================================================')
  line(' PAYLOAD CONFIG  vs  LIVE POSTGRES SCHEMA')
  line('==========================================================')
  line(`Expected tables (from config): ${expected.size}`)
  line(`Live tables (public schema)  : ${live.size}`)
  line(`In sync                      : ${ok.length}`)
  line(`Missing tables               : ${missingTables.length}`)
  line(`Tables with MISSING columns  : ${missingCols.length}`)
  line(`Tables with EXTRA columns    : ${extraCols.length}`)
  line(`Orphan tables (DB only)      : ${orphanTables.length}`)

  if (missingTables.length) {
    line('\n--- TABLES MISSING FROM DB (config defines them, DB has none) ---')
    missingTables.forEach((t) => line(`  ✗ ${t}`))
  }

  if (missingCols.length) {
    line('\n--- COLUMNS MISSING FROM DB (in Payload config, not in DB) ---')
    for (const [t, cols] of missingCols) {
      line(`  ${t}:`)
      cols.forEach((c) => line(`      - ${c}`))
    }
  }

  if (extraCols.length) {
    line('\n--- EXTRA COLUMNS IN DB (in DB, not in Payload config) ---')
    for (const [t, cols] of extraCols) {
      line(`  ${t}:`)
      cols.forEach((c) => line(`      + ${c}`))
    }
  }

  if (orphanTables.length) {
    line('\n--- ORPHAN TABLES (DB only, not in config) ---')
    orphanTables.forEach((t) => line(`  ? ${t}`))
  }

  if (!missingTables.length && !missingCols.length) {
    line('\n✅ Every field/column defined in Payload exists in the database.')
  }

  line('\n--- IN SYNC ---')
  ok.forEach((t) => line(`  ✓ ${t}`))

  await (db.pool as any)?.end?.()
  process.exit(0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
