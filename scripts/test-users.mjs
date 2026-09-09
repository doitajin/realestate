import pg from 'pg'

const client = new pg.Client('postgres://postgres:BBtech%40!2025@127.0.0.1:5432/realestate')
await client.connect()

const users = await client.query(`SELECT id, email, role FROM "users" LIMIT 10;`)
console.log('Users in DB:', users.rows)

await client.end()
