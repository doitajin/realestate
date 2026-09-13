require('dotenv/config')
const { Client } = require('pg')

const url = process.env.DATABASE_URL
if (!url) { console.error('DATABASE_URL not set'); process.exit(1) }

// Connect to the maintenance 'postgres' db (can't drop the db you're connected to).
const maint = url.replace(/\/[^/?]+(\?|$)/, '/postgres$1')

async function main() {
  const client = new Client({ connectionString: maint })
  await client.connect()
  const list = await client.query(
    "SELECT datname FROM pg_database WHERE datistemplate = false ORDER BY datname",
  )
  const names = list.rows.map((r) => r.datname)
  console.log('DATABASES BEFORE:')
  console.log(names.join('\n'))

  const LIVE = 'realestate_fresh'
  const TARGET = 'realestate'
  if (!names.includes(TARGET)) {
    console.log(`\nTARGET '${TARGET}' does not exist — nothing to drop.`)
    await client.end()
    return
  }
  if (!names.includes(LIVE)) {
    console.log(`\nWARNING: live DB '${LIVE}' not found! Aborting to avoid dropping the wrong DB.`)
    await client.end()
    process.exit(2)
  }

  console.log(`\nDropping '${TARGET}' (FORCE) — leaving '${LIVE}' intact...`)
  await client.query(`DROP DATABASE IF EXISTS "${TARGET}" WITH (FORCE)`)

  const list2 = await client.query(
    "SELECT datname FROM pg_database WHERE datistemplate = false ORDER BY datname",
  )
  console.log('\nDATABASES AFTER:')
  console.log(list2.rows.map((r) => r.datname).join('\n'))
  console.log('\nRESULT: ' + (list2.rows.map((r) => r.datname).includes(TARGET) ? 'STILL PRESENT' : 'DROPPED') + ` · live '${LIVE}' present=${list2.rows.map((r) => r.datname).includes(LIVE)}`)
  await client.end()
}

main().catch((e) => {
  console.error('ERROR:', e.message)
  process.exit(1)
})
