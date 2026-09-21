import pg from 'pg'
import fs from 'node:fs'
const url = fs.readFileSync(new URL('../../.env', import.meta.url), 'utf8')
  .split(/\r?\n/).find(l => l.startsWith('DATABASE_URL=')).slice('DATABASE_URL='.length).trim()
const c = new pg.Client({ connectionString: url })
await c.connect()
const r = await c.query(`
  select tc.table_name, kcu.column_name, ccu.table_name as ref_table
    from information_schema.table_constraints tc
    join information_schema.key_column_usage kcu on kcu.constraint_name = tc.constraint_name
    join information_schema.constraint_column_usage ccu on ccu.constraint_name = tc.constraint_name
   where tc.constraint_type='FOREIGN KEY' and ccu.table_name='users' order by 1,2`)
console.log('FK -> users:'); console.table(r.rows)
const ids = (await c.query(`select id from users where email like '%it-rev-%'`)).rows.map(x => x.id)
console.log('\ntest user ids:', ids.join(','))
for (const { table_name, column_name } of r.rows) {
  const q = await c.query(`select count(*)::int as n from ${table_name} where ${column_name} = any($1::int[])`, [ids]).catch(e => ({ rows: [{ n: 'ERR ' + e.message }] }))
  if (q.rows[0].n) console.log(`  ${table_name}.${column_name}: ${q.rows[0].n}`)
}
console.log('\nenquiries columns:'); console.table((await c.query(`select column_name from information_schema.columns where table_name='enquiries'`)).rows)
await c.end()
