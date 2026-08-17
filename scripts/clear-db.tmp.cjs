require('dotenv').config()
const { Client } = require('pg')
const c = new Client({ connectionString: process.env.DATABASE_URL })
c.connect()
  .then(async () => {
    const order = ['favorites', 'enquiries', 'viewing_requests', 'properties', 'property_types', 'amenities', 'projects', 'developers', 'agents', 'locations', 'users']
    for (const t of order) {
      try { await c.query(`DELETE FROM ${t}`) } catch (e) { console.error(t, e.message) }
    }
    console.log('Cleared seed tables.')
    await c.end()
    process.exit(0)
  })
  .catch((e) => {
    console.error('ERR', e.message)
    process.exit(1)
  })
