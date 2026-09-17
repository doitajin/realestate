/**
 * Apply the idempotent SQL statements from a migration file directly to
 * DATABASE_URL — for push-mode dev databases whose migration history table is
 * just ['dev'] and where `payload migrate` is not the right tool.
 * Usage: npx tsx scripts/apply-migration-sql.ts <path/to/migration.ts>
 */
import 'dotenv/config'

async function main() {
  const path = process.argv[2]
  if (!path) throw new Error('Usage: npx tsx scripts/apply-migration-sql.ts <migration.ts>')
  const pg = (await import('pg')).default
  const mod = await import(path)
  const statements: string[] = mod.upStatements()
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL })
  await client.connect()
  for (const statement of statements) {
    await client.query(statement)
    console.log('OK:', statement.replace(/\s+/g, ' ').slice(0, 80))
  }
  await client.end()
  console.log(`Applied ${statements.length} statement(s) from ${path}`)
}

main().catch((e) => {
  console.error('FAILED:', e?.message || e)
  process.exit(1)
})
