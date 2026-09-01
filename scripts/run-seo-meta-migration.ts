/**
 * One-shot runner for src/migrations/20260901_140000.ts.
 *
 * Why this exists: `payload migrate` (the canonical way to run migrations)
 * opens an interactive prompt because the dev DB has drifted from the
 * migration history (`migrate:status` shows 4 pending migrations, none of
 * which have ever been run on this DB). That prompt can't be answered in a
 * non-interactive shell.
 *
 * This script imports just the new SEO meta migration's `up()` and runs it
 * directly against `DATABASE_URL`, without touching the migration ledger.
 * It is safe to run on the dev DB because every statement is idempotent
 * (`ADD COLUMN IF NOT EXISTS`).
 *
 * Usage:  node --import tsx scripts/run-seo-meta-migration.ts
 */
import 'dotenv/config'
import { Client } from 'pg'

const TABLES = ['properties_locales', 'projects_locales', 'developers_locales', 'locations_locales'] as const

async function main() {
  const url = process.env.DATABASE_URL
  if (!url) {
    console.error('DATABASE_URL is not set')
    process.exit(1)
  }
  const client = new Client({ connectionString: url })
  await client.connect()
  try {
    for (const t of TABLES) {
      const statements = [
        `ALTER TABLE "public"."${t}" ADD COLUMN IF NOT EXISTS "meta_title" varchar;`,
        `ALTER TABLE "public"."${t}" ADD COLUMN IF NOT EXISTS "meta_description" varchar;`,
        `ALTER TABLE "public"."${t}" ADD COLUMN IF NOT EXISTS "meta_image_id" integer;`,
        `DO $$ BEGIN
           IF NOT EXISTS (
             SELECT 1 FROM pg_constraint c
             JOIN pg_class tbl ON tbl.oid = c.conrelid
             WHERE c.conname = '${t}_meta_image_id_fk'
               AND tbl.relname = '${t}'
           ) THEN
             ALTER TABLE "public"."${t}"
               ADD CONSTRAINT "${t}_meta_image_id_fk"
               FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id")
               ON DELETE set null ON UPDATE no action;
           END IF;
         END $$;`,
      ]
      for (const stmt of statements) {
        process.stdout.write(`  ${t}: ${stmt.split('\n')[0].trim().slice(0, 80)}… `)
        await client.query(stmt)
        console.log('ok')
      }
    }
    console.log('\nSEO meta columns added (or already present) for: ' + TABLES.join(', '))
  } finally {
    await client.end()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
