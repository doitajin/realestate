import pg from 'pg'

const client = new pg.Client('postgres://postgres:BBtech%40!2025@127.0.0.1:5432/realestate')
await client.connect()

const tables = await client.query(`SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name;`)
console.log('Tables count:', tables.rows.length)

// Check if ai_usage exists
console.log('ai_usage exists:', tables.rows.some(r => r.table_name === 'ai_usage'))

// Check seo_settings
const seo = await client.query(`SELECT * FROM "seo_settings" LIMIT 1;`).catch(e => ({ error: e.message }))
console.log('seo_settings query:', seo.error || seo.rows)

// Check site_settings
const site = await client.query(`SELECT * FROM "site_settings" LIMIT 1;`).catch(e => ({ error: e.message }))
console.log('site_settings query:', site.error || 'found ' + site.rows?.length)

await client.end()
