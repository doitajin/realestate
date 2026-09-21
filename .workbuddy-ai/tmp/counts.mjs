import pg from 'pg'
import fs from 'node:fs'
const url = fs.readFileSync(new URL('../../.env', import.meta.url), 'utf8')
  .split(/\r?\n/).find(l => l.startsWith('DATABASE_URL=')).slice('DATABASE_URL='.length).trim()
const c = new pg.Client({ connectionString: url })
await c.connect()
const r = await c.query(`
  select relname as table, n_live_tup as rows, pg_size_pretty(pg_total_relation_size(relid)) as size
    from pg_stat_user_tables
   order by pg_total_relation_size(relid) desc limit 14`)
console.table(r.rows)
console.log('total DB size:', (await c.query(`select pg_size_pretty(pg_database_size(current_database())) as s`)).rows)
await c.end()
