import pg from 'pg'
import fs from 'node:fs'
const url = fs.readFileSync(new URL('../../.env', import.meta.url), 'utf8')
  .split(/\r?\n/).find(l => l.startsWith('DATABASE_URL=')).slice('DATABASE_URL='.length).trim()
const c = new pg.Client({ connectionString: url })
await c.connect()

const tables = await c.query(`select table_name from information_schema.tables where table_schema='public' order by 1`)
const hits = []
for (const { table_name } of tables.rows) {
  if (table_name.startsWith('payload_')) continue
  const cols = await c.query(`select column_name, data_type from information_schema.columns where table_name=$1 and data_type in ('character varying','text','json','jsonb')`, [table_name])
  for (const { column_name, data_type } of cols.rows) {
    const isJson = data_type === 'json' || data_type === 'jsonb'
    // text: looks like a JSON object. json/jsonb: an object keyed by locale codes
    // that is NOT itself a lexical state (a lexical state has a top-level "root").
    const cond = isJson
      ? `jsonb_typeof(${column_name}::jsonb) = 'object'
         and not (${column_name}::jsonb ? 'root')
         and (${column_name}::jsonb ? 'en' or ${column_name}::jsonb ? 'ar')`
      : `${column_name}::text like '{%' and ${column_name}::text like '%":%'`
    const r = await c.query(
      `select $1::text as tbl, $2::text as col, $3::text as typ, _locale, _parent_id, left(${column_name}::text, 60) as val
         from ${table_name} where ${cond}`, [table_name, column_name, data_type]
    ).catch(() => ({ rows: [] }))
    hits.push(...r.rows)
  }
}
console.log('=== corrupted localized values across ALL tables ===')
console.table(hits)
console.log('TOTAL:', hits.length)
const byTable = {}
for (const h of hits) byTable[h.tbl] = (byTable[h.tbl] ?? 0) + 1
console.log('\nby table:', byTable)
await c.end()
