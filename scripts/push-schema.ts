/**
 * One-shot dev schema sync: boots Payload with PAYLOAD_DB_PUSH=true so drizzle
 * pushes the current schema to DATABASE_URL. Used to align a push-mode dev
 * database (migration table = ['dev']) with current field definitions.
 * Usage: npx tsx scripts/push-schema.ts
 */
import 'dotenv/config'

process.env.PAYLOAD_DB_PUSH = 'true'

async function main() {
  const { getPayload } = await import('payload')
  const config = (await import('../src/payload.config')).default
  const payload = await getPayload({ config: await config })
  await payload.db.destroy?.()
  console.log('PUSH SYNC DONE')
  process.exit(0)
}

main().catch((e) => {
  console.error('FAILED:', e?.stack || e?.message || e)
  process.exit(1)
})
