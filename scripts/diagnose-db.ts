import 'dotenv/config'
import pg from 'pg'

const { Pool } = pg

async function run() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL })
  console.log('Connecting to Postgres directly...')
  const client = await pool.connect()
  console.log('Connected!')

  console.log('\n--- Checking active queries / locks in Postgres ---')
  const locksRes = await client.query(`
    SELECT pid, now() - query_start AS duration, state, query
    FROM pg_stat_activity
    WHERE state != 'idle' AND pid != pg_backend_pid();
  `)
  console.log('Active queries:', locksRes.rows)

  console.log('\n--- Checking properties table row count ---')
  const countRes = await client.query('SELECT count(*) FROM "properties"')
  console.log('Total properties in DB:', countRes.rows[0].count)

  client.release()
  await pool.end()

  console.log('\n--- Testing Payload find depth 0 ---')
  const { getPayload } = await import('payload')
  const config = (await import('../src/payload.config')).default
  const payload = await getPayload({ config: await config })
  const t1 = Date.now()
  const res = await payload.find({
    collection: 'properties',
    where: { status: { equals: 'published' } },
    limit: 18,
    depth: 0,
  })
  console.log(`Payload find depth 0 took ${Date.now() - t1}ms! Docs: ${res.docs.length}`)
  console.log('Sample doc propertyMedia:', res.docs[0]?.propertyMedia)
  console.log('Sample doc propertyType:', res.docs[0]?.propertyType)
  console.log('Sample doc location:', res.docs[0]?.location)
  console.log('Sample doc assignedAgent:', res.docs[0]?.assignedAgent)
  process.exit(0)
}

run().catch((err) => {
  console.error('Error:', err)
  process.exit(1)
})
