import pg from 'pg'
import fs from 'node:fs'
const url = fs.readFileSync(new URL('../../.env', import.meta.url), 'utf8')
  .split(/\r?\n/).find(l => l.startsWith('DATABASE_URL=')).slice('DATABASE_URL='.length).trim()
const c = new pg.Client({ connectionString: url })
await c.connect()
const T = ['character varying','text','json','jsonb']
const cols = await c.query(`select table_name, column_name, data_type from information_schema.columns
  where table_schema='public' and table_name='locations_locales' and data_type = any($1::text[])`, [T])
console.table(cols.rows)
console.log('--- prefilter on locations_locales.name ---')
try {
  const r = await c.query(`select id, _parent_id, _locale, name from "locations_locales" where btrim("name"::text) like '{%' and "name"::text like '%":%'`)
  console.table(r.rows)
} catch (e) { console.log('SQL ERROR:', e.message) }
console.log('--- count via btrim ---')
const r2 = await c.query(`select count(*)::int n from locations_locales where btrim(name::text) like '{%'`)
console.log(r2.rows)
console.log('--- sample raw ---')
console.log((await c.query(`select name, length(name) l, left(name,1) f, right(name,1) t from locations_locales where _parent_id=75`)).rows)
await c.end()
