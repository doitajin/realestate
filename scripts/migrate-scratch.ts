/**
 * Rehearses the full migration chain on a FRESH database (realestate_migrate_check)
 * to prove `payload migrate` can build the schema end-to-end.
 *
 * Reads DATABASE_URL from .env (password stays out of the command line), points it
 * at the scratch DB, and spawns `payload migrate` with that env. Push is forced off
 * so the test exercises migrations only (not PAYLOAD_DB_PUSH).
 */
import { execFileSync } from 'child_process'
import { readFileSync } from 'fs'

const env = readFileSync('.env', 'utf8')
const line = env.split('\n').find((l) => l.startsWith('DATABASE_URL='))
if (!line) {
  console.error('DATABASE_URL not found in .env')
  process.exit(1)
}
const url = line.slice('DATABASE_URL='.length).trim().replace(/^["']|["']$/g, '')
const scratchUrl = url.replace(/\/([^/?]+)(\?.*)?$/, '/realestate_migrate_check$2')

const childEnv = {
  ...process.env,
  DATABASE_URL: scratchUrl,
  PAYLOAD_DB_PUSH: 'false',
  NODE_ENV: 'development',
}

console.log(`Running 'payload migrate' against ${scratchUrl}`)
try {
  const out = execFileSync('npx', ['payload', 'migrate'], {
    encoding: 'utf8',
    env: childEnv,
    cwd: process.cwd(),
    maxBuffer: 1024 * 1024 * 64,
    shell: true,
  })
  console.log(out)
  console.log('MIGRATE_EXIT=0')
} catch (e: any) {
  console.error('MESSAGE:', e?.message ?? e)
  console.error('STATUS:', e?.status)
  console.error('STDOUT:', (e?.stdout ?? '').toString())
  console.error('STDERR:', (e?.stderr ?? '').toString())
  console.error('MIGRATE_EXIT=' + (e?.status ?? 1))
  process.exit(e?.status ?? 1)
}
