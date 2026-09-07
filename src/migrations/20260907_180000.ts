import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Rating & Review module (docs/17-rating-management-module.md).
 *
 * Adds the `reviews` collection plus the denormalized `ratingSummary` roll-up
 * on the three reviewable targets: properties, projects and users (agents).
 *
 * Written by hand rather than generated: `payload migrate:create` diffs against
 * the whole database and opens interactive prompts for unrelated enums, which
 * would have produced a migration far beyond this module.
 *
 * Column naming follows Payload 3 + drizzle conventions:
 *  - single relationship  -> `<field>_id`
 *  - group sub-field      -> `<snake_group>_<field>`   (ratingSummary.average -> rating_summary_average)
 *  - select               -> enum type `enum_<table>_<field>`
 *  - number               -> numeric, text/textarea -> varchar, json -> jsonb
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  // ── 1. Enums ────────────────────────────────────────────────────────────
  await db.execute(sql.raw(`
    DO $$ BEGIN
      CREATE TYPE "public"."enum_reviews_target_type" AS ENUM ('property', 'agent', 'project');
    EXCEPTION WHEN duplicate_object THEN null;
    END $$;
  `))

  await db.execute(sql.raw(`
    DO $$ BEGIN
      CREATE TYPE "public"."enum_reviews_status" AS ENUM ('pending', 'approved', 'rejected', 'flagged');
    EXCEPTION WHEN duplicate_object THEN null;
    END $$;
  `))

  // ── 2. reviews table ────────────────────────────────────────────────────
  // Only one of property_id / agent_id / project_id is ever set; a partial
  // unique index per target enforces "one review per customer per target".
  await db.execute(sql.raw(`
    CREATE TABLE IF NOT EXISTS "reviews" (
      "id" serial PRIMARY KEY NOT NULL,
      "customer_id" integer NOT NULL,
      "target_type" "enum_reviews_target_type" NOT NULL,
      "property_id" integer,
      "agent_id" integer,
      "project_id" integer,
      "overall" numeric NOT NULL,
      "title" varchar,
      "comment" varchar NOT NULL,
      "property_criteria_value" numeric,
      "property_criteria_location" numeric,
      "property_criteria_condition" numeric,
      "property_criteria_accuracy" numeric,
      "agent_criteria_responsiveness" numeric,
      "agent_criteria_knowledge" numeric,
      "agent_criteria_professionalism" numeric,
      "project_criteria_value" numeric,
      "project_criteria_amenities" numeric,
      "project_criteria_construction_quality" numeric,
      "project_criteria_location" numeric,
      "status" "enum_reviews_status" DEFAULT 'pending'::"enum_reviews_status" NOT NULL,
      "verified_interaction" boolean DEFAULT false,
      "source_viewing_id" integer,
      "source_enquiry_id" integer,
      "moderated_by_id" integer,
      "moderated_at" timestamp(3) with time zone,
      "moderation_note" varchar,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );
  `))

  // ── 3. Foreign keys ─────────────────────────────────────────────────────
  const foreignKeys: Array<[string, string, string]> = [
    ['reviews_customer_id_users_id_fk', 'customer_id', 'users'],
    ['reviews_property_id_properties_id_fk', 'property_id', 'properties'],
    ['reviews_agent_id_users_id_fk', 'agent_id', 'users'],
    ['reviews_project_id_projects_id_fk', 'project_id', 'projects'],
    ['reviews_source_viewing_id_viewing_requests_id_fk', 'source_viewing_id', 'viewing_requests'],
    ['reviews_source_enquiry_id_enquiries_id_fk', 'source_enquiry_id', 'enquiries'],
    ['reviews_moderated_by_id_users_id_fk', 'moderated_by_id', 'users'],
  ]

  for (const [name, column, table] of foreignKeys) {
    await db.execute(sql.raw(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '${name}') THEN
          ALTER TABLE "reviews"
            ADD CONSTRAINT "${name}"
            FOREIGN KEY ("${column}") REFERENCES "public"."${table}"("id")
            ON DELETE set null ON UPDATE no action;
        END IF;
      END $$;
    `))
  }

  // ── 4. Indexes ──────────────────────────────────────────────────────────
  await db.execute(sql.raw(`
    CREATE INDEX IF NOT EXISTS "reviews_customer_idx"    ON "reviews" USING btree ("customer_id");
    CREATE INDEX IF NOT EXISTS "reviews_target_type_idx" ON "reviews" USING btree ("target_type");
    CREATE INDEX IF NOT EXISTS "reviews_property_idx"    ON "reviews" USING btree ("property_id");
    CREATE INDEX IF NOT EXISTS "reviews_agent_idx"       ON "reviews" USING btree ("agent_id");
    CREATE INDEX IF NOT EXISTS "reviews_project_idx"     ON "reviews" USING btree ("project_id");
    CREATE INDEX IF NOT EXISTS "reviews_overall_idx"     ON "reviews" USING btree ("overall");
    CREATE INDEX IF NOT EXISTS "reviews_status_idx"      ON "reviews" USING btree ("status");
    CREATE INDEX IF NOT EXISTS "reviews_created_at_idx"  ON "reviews" USING btree ("created_at");
    CREATE INDEX IF NOT EXISTS "reviews_updated_at_idx"  ON "reviews" USING btree ("updated_at");
  `))

  // ── 5. One review per customer per target ────────────────────────────────
  await db.execute(sql.raw(`
    CREATE UNIQUE INDEX IF NOT EXISTS "reviews_customer_property_unique"
      ON "reviews" USING btree ("customer_id", "property_id") WHERE "property_id" IS NOT NULL;
    CREATE UNIQUE INDEX IF NOT EXISTS "reviews_customer_agent_unique"
      ON "reviews" USING btree ("customer_id", "agent_id") WHERE "agent_id" IS NOT NULL;
    CREATE UNIQUE INDEX IF NOT EXISTS "reviews_customer_project_unique"
      ON "reviews" USING btree ("customer_id", "project_id") WHERE "project_id" IS NOT NULL;
  `))

  // ── 6. ratingSummary roll-up columns ────────────────────────────────────
  await db.execute(sql.raw(`
    ALTER TABLE "properties"
      ADD COLUMN IF NOT EXISTS "rating_summary_average" numeric,
      ADD COLUMN IF NOT EXISTS "rating_summary_count" numeric,
      ADD COLUMN IF NOT EXISTS "rating_summary_distribution" jsonb,
      ADD COLUMN IF NOT EXISTS "rating_summary_value" numeric,
      ADD COLUMN IF NOT EXISTS "rating_summary_location" numeric,
      ADD COLUMN IF NOT EXISTS "rating_summary_condition" numeric,
      ADD COLUMN IF NOT EXISTS "rating_summary_accuracy" numeric;

    ALTER TABLE "projects"
      ADD COLUMN IF NOT EXISTS "rating_summary_average" numeric,
      ADD COLUMN IF NOT EXISTS "rating_summary_count" numeric,
      ADD COLUMN IF NOT EXISTS "rating_summary_distribution" jsonb,
      ADD COLUMN IF NOT EXISTS "rating_summary_value" numeric,
      ADD COLUMN IF NOT EXISTS "rating_summary_amenities" numeric,
      ADD COLUMN IF NOT EXISTS "rating_summary_construction_quality" numeric,
      ADD COLUMN IF NOT EXISTS "rating_summary_location" numeric;

    ALTER TABLE "users"
      ADD COLUMN IF NOT EXISTS "rating_summary_average" numeric,
      ADD COLUMN IF NOT EXISTS "rating_summary_count" numeric,
      ADD COLUMN IF NOT EXISTS "rating_summary_distribution" jsonb,
      ADD COLUMN IF NOT EXISTS "rating_summary_responsiveness" numeric,
      ADD COLUMN IF NOT EXISTS "rating_summary_knowledge" numeric,
      ADD COLUMN IF NOT EXISTS "rating_summary_professionalism" numeric;
  `))
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql.raw(`
    ALTER TABLE "users"
      DROP COLUMN IF EXISTS "rating_summary_professionalism",
      DROP COLUMN IF EXISTS "rating_summary_knowledge",
      DROP COLUMN IF EXISTS "rating_summary_responsiveness",
      DROP COLUMN IF EXISTS "rating_summary_distribution",
      DROP COLUMN IF EXISTS "rating_summary_count",
      DROP COLUMN IF EXISTS "rating_summary_average";

    ALTER TABLE "projects"
      DROP COLUMN IF EXISTS "rating_summary_location",
      DROP COLUMN IF EXISTS "rating_summary_construction_quality",
      DROP COLUMN IF EXISTS "rating_summary_amenities",
      DROP COLUMN IF EXISTS "rating_summary_value",
      DROP COLUMN IF EXISTS "rating_summary_distribution",
      DROP COLUMN IF EXISTS "rating_summary_count",
      DROP COLUMN IF EXISTS "rating_summary_average";

    ALTER TABLE "properties"
      DROP COLUMN IF EXISTS "rating_summary_accuracy",
      DROP COLUMN IF EXISTS "rating_summary_condition",
      DROP COLUMN IF EXISTS "rating_summary_location",
      DROP COLUMN IF EXISTS "rating_summary_value",
      DROP COLUMN IF EXISTS "rating_summary_distribution",
      DROP COLUMN IF EXISTS "rating_summary_count",
      DROP COLUMN IF EXISTS "rating_summary_average";

    DROP TABLE IF EXISTS "reviews" CASCADE;
    DROP TYPE IF EXISTS "public"."enum_reviews_status" CASCADE;
    DROP TYPE IF EXISTS "public"."enum_reviews_target_type" CASCADE;
  `))
}
