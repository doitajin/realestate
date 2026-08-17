require('dotenv').config()
const { Client } = require('pg')
const c = new Client({ connectionString: process.env.DATABASE_URL })
c.connect()
  .then(async () => {
    const r = await c.query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name",
    )
    console.log('TABLES:', r.rows.map((x) => x.table_name).join(', ') || '(none)')
    await c.end()
  })
  .catch((e) => {
    console.error('ERR', e.message)
    process.exit(1)
  })
