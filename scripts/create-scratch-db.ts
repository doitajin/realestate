/**
 * Creates a fresh scratch database for rehearsing `payload migrate` from scratch.
 * Reads DATABASE_URL from the project .env (so the password never appears on the
 * command line), points a maintenance connection at the `postgres` DB, and
 * drops/recreates `realestate_migrate_check`.
 */
import { Client } from 'pg'
import { readFileSync } from 'fs'

const env = readFileSync('.env', 'utf8')
const line = env.split('\n').find((l) => l.startsWith('DATABASE_URL='))
if (!line) {
  console.error('DATABASE_URL not found in .env')
  process.exit(1)
}
const url = line.slice('DATABASE_URL='.length).trim().replace(/^["']|["']$/g, '')
const adminUrl = url.replace(/\/([^/?]+)(\?.*)?$/, '/postgres$2')

const SCRATCH = 'realestate_migrate_check'

async function main() {
  const admin = new Client({ connectionString: adminUrl })
  await admin.connect()
  await admin.query(`DROP DATABASE IF EXISTS ${SCRATCH} WITH (FORCE)`).catch(() => {})
  await admin.query(`CREATE DATABASE ${SCRATCH}`)
  await admin.end()
  console.log(`Created database ${SCRATCH}`)
}

main().catch((e) => {
  console.error('FATAL', e)
  process.exit(1)
})
