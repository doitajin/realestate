import 'dotenv/config'
import { Client } from 'pg'

const c = new Client({ connectionString: process.env.DATABASE_URL })
await c.connect()

for (const t of ['developers', 'developers_locales', 'agents', 'agents_locales']) {
  const r = await c.query(
    `SELECT column_name, data_type, is_nullable
       FROM information_schema.columns
      WHERE table_schema='public' AND table_name=$1
      ORDER BY ordinal_position`,
    [t],
  )
  console.log(`\n${t}  (${r.rows.length} cols)`)
  if (!r.rows.length) {
    console.log('   *** TABLE DOES NOT EXIST ***')
    continue
  }
  for (const row of r.rows) {
    console.log(`   ${row.column_name.padEnd(28)} ${row.data_type}`)
  }
}

// How much data is sitting in the orphaned flat columns?
for (const [t, col] of [
  ['developers', 'website'],
  ['agents', 'name'],
  ['agents', 'phone'],
  ['enquiries', 'message'],
  ['notifications', 'message'],
] as Array<[string, string]>) {
  try {
    const r = await c.query(`SELECT COUNT(*)::int AS n FROM ${t} WHERE ${col} IS NOT NULL`)
    console.log(`\nrows with data in orphaned column ${t}.${col}: ${r.rows[0].n}`)
  } catch (e: any) {
    console.log(`\n${t}.${col}: ${e.message.split('\n')[0]}`)
  }
}

await c.end()
