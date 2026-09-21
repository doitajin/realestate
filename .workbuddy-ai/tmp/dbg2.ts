import 'dotenv/config'
import pg from 'pg'
console.log('DATABASE_URL from env:', (process.env.DATABASE_URL ?? '(unset)').replace(/:[^:@]*@/, ':***@'))
const c = new pg.Client({ connectionString: process.env.DATABASE_URL })
await c.connect()
console.log('connected to database:', (await c.query('select current_database() as db, current_user as usr')).rows)
console.log('locations_locales rows:', (await c.query('select count(*)::int n from locations_locales')).rows)
await c.end()
