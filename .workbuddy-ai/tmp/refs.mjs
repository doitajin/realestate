import pg from 'pg'
import fs from 'node:fs'
const url = fs.readFileSync(new URL('../../.env', import.meta.url), 'utf8')
  .split(/\r?\n/).find(l => l.startsWith('DATABASE_URL=')).slice('DATABASE_URL='.length).trim()
const c = new pg.Client({ connectionString: url })
await c.connect()

// every column that references locations / properties / property_types
const fks = await c.query(`
  select tc.table_name, kcu.column_name, ccu.table_name as ref_table
    from information_schema.table_constraints tc
    join information_schema.key_column_usage kcu on kcu.constraint_name = tc.constraint_name
    join information_schema.constraint_column_usage ccu on ccu.constraint_name = tc.constraint_name
   where tc.constraint_type='FOREIGN KEY' and ccu.table_name in ('locations','properties','property_types')
   order by ccu.table_name, tc.table_name, kcu.column_name`)
console.log('FK references into the three tables:')
console.table(fks.rows)

const targets = { locations: [72,73,74,75], properties: [42,43,44,45], property_types: [27,28,29,30] }
console.log('\n=== inbound references to the leaked test rows ===')
for (const r of fks.rows) {
  const ids = targets[r.ref_table]
  if (!ids) continue
  const q = await c.query(`select '${r.table_name}.${r.column_name}' as src, ${r.column_name} as ref_id, count(*)::int as n from ${r.table_name} where ${r.column_name} = any($1::int[]) group by 1,2 order by 2`, [ids]).catch(e => ({ rows: [], err: e.message }))
  if (q.rows.length) console.table(q.rows)
}
console.log('(blank above = no inbound references)')

console.log('\n=== the leaked parent rows ===')
console.table((await c.query(`select id, slug, type, is_active from locations where id = any($1::int[]) order by id`, [targets.locations])).rows)
console.table((await c.query(`select id, slug, purpose, price from properties where id = any($1::int[]) order by id`, [targets.properties])).rows)
console.table((await c.query(`select id, slug, is_active from property_types where id = any($1::int[]) order by id`, [targets.property_types])).rows)
await c.end()
