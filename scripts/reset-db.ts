/**
 * Full database reset for a fresh start.
 *
 * Why the extra enum step: `DROP SCHEMA public CASCADE` can leave user-defined
 * ENUM types behind when something still references them, which then collide
 * with Payload's `push`. We drop every enum type explicitly first, then the
 * schema, then recreate and let Payload re-push from the current config
 * (requires NODE_ENV=development + PAYLOAD_DB_PUSH=true). Finally we recreate
 * the single super_admin `ajin@bitzburg.com` so the panel stays reachable.
 *
 * Run: NODE_ENV=development PAYLOAD_DB_PUSH=true npx tsx scripts/reset-db.ts
 */
import 'dotenv/config'
import { Client } from 'pg'
import { getPayload } from 'payload'
import configPromise from '../src/payload.config.js'

// Allow targeting a different database (e.g. a fresh one) without editing .env:
//   RESET_DB_NAME=realestate_fresh npx tsx scripts/reset-db.ts
if (process.env.RESET_DB_NAME) {
  process.env.DATABASE_URL = (process.env.DATABASE_URL || '').replace(
    /\/[^/?]+(\?|$)/,
    `/${process.env.RESET_DB_NAME}$1`,
  )
}

const ADMIN_EMAIL = 'ajin@bitzburg.com'
const ADMIN_PASSWORD = process.env.RESET_ADMIN_PASSWORD || 'Ajin@Bitzburg2026!'

async function main() {
  const c = new Client({ connectionString: process.env.DATABASE_URL })
  await c.connect()

  console.log('Dropping enum types ...')
  const enums = await c.query(
    "SELECT n.nspname, t.typname FROM pg_type t JOIN pg_namespace n ON n.oid=t.typnamespace WHERE t.typtype='e' AND n.nspname='public'",
  )
  for (const e of enums.rows) {
    await c.query(`DROP TYPE IF EXISTS "${e.nspname}"."${e.typname}" CASCADE`)
  }
  console.log(`  dropped ${enums.rows.length} enum types`)

  console.log('Dropping schema public ...')
  await c.query('DROP SCHEMA public CASCADE')
  await c.query('CREATE SCHEMA public')
  await c.query('GRANT ALL ON SCHEMA public TO public')
  console.log('Schema recreated.')

  await c.end()

  console.log('Pushing schema from config ...')
  const payload = await getPayload({ config: configPromise })
  console.log('Schema pushed.')

  console.log(`Creating admin ${ADMIN_EMAIL} ...`)
  const existing = await payload.find({
    collection: 'users',
    where: { email: { equals: ADMIN_EMAIL } },
    limit: 1,
    overrideAccess: true,
  })
  if (existing.totalDocs === 0) {
    await payload.create({
      collection: 'users',
      data: {
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
        role: 'super_admin',
        name: 'Ajin',
      } as any,
      overrideAccess: true,
    })
    console.log(`Admin created. TEMP password: ${ADMIN_PASSWORD}`)
  } else {
    console.log('Admin already exists, skipping.')
  }

  const { totalDocs } = await payload.count({ collection: 'users', overrideAccess: true })
  console.log(`Users after reset: ${totalDocs}`)

  await payload.db.destroy?.()
  process.exit(0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
