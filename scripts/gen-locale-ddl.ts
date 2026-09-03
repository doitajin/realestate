/**
 * Generates the exact CREATE TABLE / ADD COLUMN DDL for every table and column
 * that exists in the Payload config's Drizzle schema but is missing from the
 * live database. Types come straight from Drizzle, so they match what Payload
 * expects byte-for-byte.
 */
import 'dotenv/config'
import { getTableColumns, getTableName, is } from 'drizzle-orm'
import { PgTable } from 'drizzle-orm/pg-core'
import { getPayload } from 'payload'
import configPromise from '../src/payload.config.js'

async function main() {
  const payload = await getPayload({ config: configPromise })
  const db: any = payload.db

  const live = new Set<string>()
  const liveCols = new Map<string, Set<string>>()
  const res = await db.pool.query(
    `SELECT table_name, column_name FROM information_schema.columns WHERE table_schema='public'`,
  )
  for (const r of res.rows as Array<{ table_name: string; column_name: string }>) {
    live.add(r.table_name)
    if (!liveCols.has(r.table_name)) liveCols.set(r.table_name, new Set())
    liveCols.get(r.table_name)!.add(r.column_name)
  }

  const out: string[] = []
  out.push('/* MISSING TABLES */')
  for (const [, value] of Object.entries(db.tables as Record<string, unknown>)) {
    if (!is(value, PgTable)) continue
    const tableName = getTableName(value as PgTable)
    if (live.has(tableName)) continue
    if (!tableName.endsWith('_locales')) continue

    const cols = getTableColumns(value as PgTable)
    const defs = Object.values(cols).map((c: any) => {
      const type = c.getSQLType()
      const nn = c.notNull ? ' NOT NULL' : ''
      const pk = c.primary ? ' PRIMARY KEY' : ''
      return `      ${JSON.stringify(c.name)} ${type}${pk}${nn}`
    })
    out.push(`TABLE ${tableName}`)
    out.push(defs.join(',\n'))
    out.push('')
  }

  out.push('/* MISSING COLUMNS */')
  for (const [, value] of Object.entries(db.tables as Record<string, unknown>)) {
    if (!is(value, PgTable)) continue
    const tableName = getTableName(value as PgTable)
    if (!live.has(tableName)) continue
    const existing = liveCols.get(tableName)!
    const cols = getTableColumns(value as PgTable)
    for (const c of Object.values(cols) as any[]) {
      if (existing.has(c.name)) continue
      out.push(
        `COLUMN ${tableName}.${c.name}  type=${c.getSQLType()} notNull=${!!c.notNull} default=${c.default !== undefined ? 'yes' : 'no'}`,
      )
    }
  }

  console.log(out.join('\n'))
  await db.pool?.end?.()
  process.exit(0)
}

main().catch((e) => {
  console.error('FATAL', e)
  process.exit(1)
})
