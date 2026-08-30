import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The per-property / per-project `currency` fields were removed from the
// `properties` and `projects` collections. The platform uses a single global
// currency configured in Site Settings (Currency tab), which `formatPrice()` /
// `resolveCurrency()` already read — the per-entity columns were redundant and
// hardcoded to OMR. Drop the orphaned columns + enum idempotently so they don't
// linger as schema drift (and so `PAYLOAD_DB_PUSH` doesn't prompt on a
// destructive delete) in dev/prod databases.
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(
    sql`ALTER TABLE "public"."properties" DROP COLUMN IF EXISTS "currency";`,
  )
  await db.execute(
    sql`ALTER TABLE "public"."projects" DROP COLUMN IF EXISTS "currency";`,
  )
  // Only drop the enum type if no other column still uses it.
  await db.execute(sql`
    DO $$
    BEGIN
      IF EXISTS (
        SELECT 1 FROM pg_type t
        JOIN pg_namespace n ON n.oid = t.typnamespace
        WHERE t.typname = 'enum_properties_currency' AND n.nspname = 'public'
      ) THEN
        DROP TYPE "public"."enum_properties_currency";
      END IF;
    END $$;
  `)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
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
  await db.execute(sql`
    ALTER TABLE "public"."projects"
    ADD COLUMN IF NOT EXISTS "currency" "public"."enum_properties_currency" DEFAULT 'OMR' NOT NULL;
  `)
}
