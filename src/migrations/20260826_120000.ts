import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Ensure the `media` collection has an explicit `prefix` column. The
// cloud-storage plugin injects a `prefix` field at runtime, and
// `PAYLOAD_DB_PUSH=true` already created it in dev databases, but it was never
// committed to a migration. Add it idempotently so fresh/production databases
// are not relying on push-only schema drift.
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "public"."media"
    ADD COLUMN IF NOT EXISTS "prefix" varchar;
  `)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`ALTER TABLE "public"."media" DROP COLUMN IF EXISTS "prefix";`)
}
