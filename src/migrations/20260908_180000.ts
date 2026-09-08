import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Review module Phase C — helpful votes + agent/staff responses.
 *
 * Adds to the `reviews` collection:
 *  - `helpful_count`    — running tally of "helpful" votes
 *  - `helpful_voters`   — JSON array of voter user IDs (deduplication)
 *  - `response_body`    — public reply text from agent/staff
 *  - `response_by_id`   — FK to the user who responded
 *  - `response_at`      — timestamp of the response
 *
 * Hand-written because `payload migrate:create` diffs the whole database
 * and opens interactive prompts for unrelated enums.
 *
 * All changes are idempotent (`IF NOT EXISTS`) so re-running is safe.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  // ── 1. New columns on `reviews` ─────────────────────────────────────────
  await db.execute(sql.raw(`
    ALTER TABLE "reviews"
      ADD COLUMN IF NOT EXISTS "helpful_count" numeric DEFAULT 0,
      ADD COLUMN IF NOT EXISTS "helpful_voters" jsonb DEFAULT '[]'::jsonb,
      ADD COLUMN IF NOT EXISTS "response_body" varchar,
      ADD COLUMN IF NOT EXISTS "response_by_id" integer,
      ADD COLUMN IF NOT EXISTS "response_at" timestamp(3) with time zone;
  `))

  // ── 2. Foreign key: response_by_id → users.id ───────────────────────────
  await db.execute(sql.raw(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'reviews_response_by_id_users_id_fk'
      ) THEN
        ALTER TABLE "reviews"
          ADD CONSTRAINT "reviews_response_by_id_users_id_fk"
          FOREIGN KEY ("response_by_id") REFERENCES "public"."users"("id")
          ON DELETE set null ON UPDATE no action;
      END IF;
    END $$;
  `))

  // ── 3. Index on helpful_count for leader-board style sorting ────────────
  await db.execute(sql.raw(`
    CREATE INDEX IF NOT EXISTS "reviews_helpful_count_idx"
      ON "reviews" USING btree ("helpful_count");
  `))
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql.raw(`
    ALTER TABLE "reviews"
      DROP COLUMN IF EXISTS "response_at",
      DROP COLUMN IF EXISTS "response_by_id",
      DROP COLUMN IF EXISTS "response_body",
      DROP COLUMN IF EXISTS "helpful_voters",
      DROP COLUMN IF EXISTS "helpful_count";
  `))

  await db.execute(sql.raw(`
    DROP INDEX IF EXISTS "reviews_helpful_count_idx";
  `))
}
