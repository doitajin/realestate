import pg from 'pg'
import fs from 'node:fs'
const url = fs.readFileSync(new URL('../../.env', import.meta.url), 'utf8')
  .split(/\r?\n/).find(l => l.startsWith('DATABASE_URL=')).slice('DATABASE_URL='.length).trim()
const c = new pg.Client({ connectionString: url })
await c.connect()
const show = async (label, sql) => {
  try { const r = await c.query(sql); console.log(`=== ${label} (${r.rowCount}) ===`); if (r.rowCount) console.table(r.rows) }
  catch (e) { console.log(`=== ${label} — ERR ${e.message}`) }
}
await show('test users', `select id, email, role from users where email like '%it-rev-%' order by id`)
await show('test enquiries', `select id, left(message,40) as message, status, property_id from enquiries where message like '%it-rev-%' order by id`)
await show('test reviews', `select r.id, r.property_id, r.status from reviews r join properties p on p.id=r.property_id where p.slug like 'rev-it-rev-%' order by r.id`)
await show('test favorites', `select f.id, f.property_id from favorites f join properties p on p.id=f.property_id where p.slug like 'rev-it-rev-%'`)
await show('test viewing_requests', `select vr.id, vr.property_id from viewing_requests vr join properties p on p.id=vr.property_id where p.slug like 'rev-it-rev-%'`)
await show('saved_searches pointing at test locations', `select id, name, location from saved_searches where location::text like '%it-rev-%'`)
await show('projects pointing at test locations', `select id, slug from projects where location_id = any(array[72,73,74,75])`)
await show('property_types_locales columns', `select column_name from information_schema.columns where table_name='property_types_locales'`)
await c.end()
