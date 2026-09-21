import pg from 'pg'
import fs from 'node:fs'
const url = fs.readFileSync(new URL('../../.env', import.meta.url), 'utf8')
  .split(/\r?\n/).find(l => l.startsWith('DATABASE_URL=')).slice('DATABASE_URL='.length).trim()
const c = new pg.Client({ connectionString: url })
await c.connect()
const mode = process.argv[2]
if (mode === 'inject') {
  const r = await c.query(`insert into locations (slug, type, is_active) values ('zz-integrity-gate-probe', 'area', true) returning id`)
  const id = r.rows[0].id
  await c.query(`insert into locations_locales (_locale, _parent_id, name) values ('en', $1, '{"en":"Probe Location"}')`, [id])
  await c.query(`insert into locations_locales (_locale, _parent_id, name) values ('ar', $1, 'موقع')`, [id])
  console.log('injected location id', id)
} else {
  const r = await c.query(`select id, _locale, name from locations_locales where _parent_id in (select id from locations where slug='zz-integrity-gate-probe') order by _locale`)
  console.table(r.rows)
  await c.query(`delete from locations_locales where _parent_id in (select id from locations where slug='zz-integrity-gate-probe')`)
  await c.query(`delete from locations where slug='zz-integrity-gate-probe'`)
  console.log('probe removed')
}
await c.end()
