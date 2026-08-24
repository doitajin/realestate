import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Re-add the per-property `currency` field on `properties`. The enum type and
// column are created only if they do not already exist, so this is safe to run
// even if the field is already present (e.g. fresh databases from the baseline
// migration that still include it).
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_type t
        JOIN pg_namespace n ON n.oid = t.typnamespace
        WHERE t.typname = 'enum_properties_currency' AND n.nspname = 'public'
      ) THEN
        CREATE TYPE "public"."enum_properties_currency" AS ENUM('OMR');
      END IF;
    END $$;
  `)
  await db.execute(sql`
    ALTER TABLE "public"."properties"
    ADD COLUMN IF NOT EXISTS "currency" "public"."enum_properties_currency" DEFAULT 'OMR' NOT NULL;
  `)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`ALTER TABLE "public"."properties" DROP COLUMN IF EXISTS "currency";`)
  await db.execute(sql`DROP TYPE IF EXISTS "public"."enum_properties_currency";`)
}
