  import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Materialises the `lead` relationship on `viewing-requests`.
 *
 * `ViewingRequests.ts` declares `lead` (relationship -> enquiries, indexed) but
 * no migration was ever run for it, so every read that touches the field dies
 * with:
 *   error: column viewing_requests.lead_id does not exist
 * (most visibly the agent lead detail page, which queries
 *  `viewing-requests` where `lead: { equals: leadId }`).
 *
 * Hand-written like the other migrations in this folder because the database
 * was push-built — `payload migrate` would replay the whole set against the
 * existing schema. All statements are idempotent.
 *
 * Note: existing rows keep `lead_id = NULL`; the create paths
 * (`/api/viewings`, the AI `bookViewing` tool) populate it going forward.
 * `scripts/backfill-viewing-leads.ts` can link historical rows.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql.raw(`
    ALTER TABLE "viewing_requests" ADD COLUMN IF NOT EXISTS "lead_id" integer;

    DO $$ BEGIN
      ALTER TABLE "viewing_requests" ADD CONSTRAINT "viewing_requests_lead_fk"
        FOREIGN KEY ("lead_id") REFERENCES "public"."enquiries"("id") ON DELETE set null ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;

    CREATE INDEX IF NOT EXISTS "viewing_requests_lead_idx" ON "viewing_requests" USING btree ("lead_id");
  `))
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql.raw(`
    DROP INDEX IF EXISTS "viewing_requests_lead_idx";
    ALTER TABLE "viewing_requests" DROP COLUMN IF EXISTS "lead_id" CASCADE;
  `))
}
