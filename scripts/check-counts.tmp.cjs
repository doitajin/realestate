require('dotenv').config()
const { Client } = require('pg')
const c = new Client({ connectionString: process.env.DATABASE_URL })
c.connect()
  .then(async () => {
    const tables = ['users', 'agents', 'locations', 'property_types', 'amenities', 'developers', 'projects', 'properties']
    for (const t of tables) {
      const r = await c.query(`SELECT count(*)::int AS n FROM ${t}`)
      console.log(t, r.rows[0].n)
    }
    await c.end()
  })
  .catch((e) => {
    console.error('ERR', e.message)
    process.exit(1)
  })
