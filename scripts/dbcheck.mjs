import { Client } from 'pg'
const url = process.env.DATABASE_URL
if (!url) { console.log('NO_URL'); process.exit(0) }
const c = new Client({ connectionString: url })
try {
  await c.connect()
  const r = await c.query("SELECT count(*) FROM information_schema.tables WHERE table_schema='public'")
  console.log('DB_OK tables=', r.rows[0].count)
  await c.end()
} catch (e) {
  console.log('DB_FAIL', e.message)
}
