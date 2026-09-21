import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Drop the orphaned `feature_flags` collection.
 *
 * The `feature-flags` collection was removed from the app (no runtime consumer
 * ever read it — see docs/reference/09-known-gaps.md §2). Its tables were
 * previously created by the localization rollout (migration 20260903_223000
 * added `feature_flags_locales`) and by Payload's schema push (the `feature_flags`
 * base table). This migration reclaims them.
 *
 * Both drops use IF EXISTS … CASCADE so the migration is safe to run even if the
 * tables were already removed by another path. The locale table is dropped first
 * because it holds a FK to `feature_flags`.
 */

export async function up({ db }: MigrateUpArgs): Promise<void> {
  // Remove the inert relationship column Payload created for the feature-flags
  // relation. Dropping the table with CASCADE removes the FK but leaves this
  // column behind, so drop it explicitly for a clean removal.
  await db.execute(sql.raw(`ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "feature-flagsID";`))
  await db.execute(sql.raw(`DROP TABLE IF EXISTS "feature_flags_locales" CASCADE;`))
  await db.execute(sql.raw(`DROP TABLE IF EXISTS "feature_flags" CASCADE;`))
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  // Structure only — the data is gone. Recreate empty shells so a rollback does
  // not error; nothing in the app reads these tables anymore.
  await db.execute(sql.raw(`
    CREATE TABLE IF NOT EXISTS "feature_flags" (
      "id" serial PRIMARY KEY NOT NULL,
      "key" varchar NOT NULL,
      "label" varchar,
      "description" varchar,
      "enabled" boolean DEFAULT false,
      "environment" varchar DEFAULT 'all',
      "rollout" numeric DEFAULT 100,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );
  `))

  await db.execute(sql.raw(`
    CREATE TABLE IF NOT EXISTS "feature_flags_locales" (
      "id" serial PRIMARY KEY NOT NULL,
      "_locale" "_locales" NOT NULL,
      "_parent_id" integer NOT NULL,
      "label" varchar,
      "description" varchar
    );
  `))

  await db.execute(sql.raw(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'feature_flags_locales_parent_id_fk'
      ) THEN
        ALTER TABLE "feature_flags_locales"
          ADD CONSTRAINT "feature_flags_locales_parent_id_fk"
          FOREIGN KEY ("_parent_id") REFERENCES "public"."feature_flags"("id")
          ON DELETE cascade ON UPDATE no action;
      END IF;
    END $$;
  `))
}
