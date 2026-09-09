import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Adds the two global slugs (`site-settings`, `seo-settings`) to
 * `payload_locked_documents_rels`.
 *
 * Both columns were missing from the live schema while Payload's generated
 * schema expects them, so every admin query joining that table failed
 * ("Failed query: select distinct payload_locked_documents..."), which made
 * most CMS panels fail to render.
 *
 * Hand-written (same as 20260908_180000) because `payload migrate:create`
 * diffs the whole database and opens interactive prompts for unrelated enums.
 * All statements are idempotent, so re-running is safe.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql.raw(`
    ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "site_settings_id" integer;
    ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "seo_settings_id" integer;
    DO $$ BEGIN
      ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_site_settings_fk"
        FOREIGN KEY ("site_settings_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;
    DO $$ BEGIN
      ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_seo_settings_fk"
        FOREIGN KEY ("seo_settings_id") REFERENCES "public"."seo_settings"("id") ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;
    CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_site_settings_idx" ON "payload_locked_documents_rels" USING btree ("site_settings_id");
    CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_seo_settings_idx" ON "payload_locked_documents_rels" USING btree ("seo_settings_id");
  `))
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql.raw(`
    ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "site_settings_id" CASCADE;
    ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "seo_settings_id" CASCADE;
  `))
}
