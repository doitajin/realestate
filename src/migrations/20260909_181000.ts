import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Materialises the `ai-usage` collection (added to payload.config.ts + the
 * generated Drizzle schema) in the live database.
 *
 * Two things were missing while Payload's generated schema expects them:
 *   1. the `ai_usage` table itself (does not exist), and
 *   2. the `ai_usage_id` relationship column on `payload_locked_documents_rels`
 *      (the locked-documents feature SELECTs every `*_id` column, so its
 *      absence throws "column payload_locked_documents_rels.ai_usage_id does
 *      not exist" and breaks admin panels / the quota upsert).
 *
 * Hand-written (same convention as 20260909_160000) because `payload migrate`
 * would replay the whole migration set against a push-built schema. All
 * statements are idempotent, so re-running is safe.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql.raw(`
    CREATE TABLE IF NOT EXISTS "ai_usage" (
      "id" serial PRIMARY KEY NOT NULL,
      "user_id" integer NOT NULL,
      "day" varchar NOT NULL,
      "count" numeric NOT NULL DEFAULT 0
    );

    DO $$ BEGIN
      ALTER TABLE "ai_usage" ADD CONSTRAINT "ai_usage_user_fk"
        FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;

    CREATE INDEX IF NOT EXISTS "ai_usage_user_idx" ON "ai_usage" USING btree ("user_id");
    CREATE INDEX IF NOT EXISTS "ai_usage_day_idx" ON "ai_usage" USING btree ("day");
    CREATE UNIQUE INDEX IF NOT EXISTS "user_day_idx" ON "ai_usage" USING btree ("user_id","day");

    ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "ai_usage_id" integer;

    DO $$ BEGIN
      ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_ai_usage_fk"
        FOREIGN KEY ("ai_usage_id") REFERENCES "public"."ai_usage"("id") ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;

    CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_ai_usage_idx" ON "payload_locked_documents_rels" USING btree ("ai_usage_id");
  `))
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql.raw(`
    ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "ai_usage_id" CASCADE;
    DROP TABLE IF EXISTS "ai_usage" CASCADE;
  `))
}
