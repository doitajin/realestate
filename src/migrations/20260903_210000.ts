import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Adds the `locale` column to `users_texts` (the localized `preferredLocations`
 * hasMany-text field on Users) plus the two indexes Payload generates alongside
 * it.
 *
 * `users_texts` itself is never created by the baseline migration
 * (20260816_215946) because the field did not exist when that snapshot was
 * generated, so on a fresh database this migration used to fail with
 * `relation "users_texts" does not exist`. It now creates the table first —
 * matching the shape Payload generates for a hasMany text field — which makes
 * the migration chain runnable end-to-end on an empty database.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "users_texts" (
      "id" serial PRIMARY KEY NOT NULL,
      "order" integer NOT NULL,
      "parent_id" integer NOT NULL,
      "path" varchar NOT NULL,
      "text" varchar
    );
  `)
  await db.execute(sql`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'users_texts_parent_fk'
      ) THEN
        ALTER TABLE "users_texts"
          ADD CONSTRAINT "users_texts_parent_fk"
          FOREIGN KEY ("parent_id") REFERENCES "public"."users"("id")
          ON DELETE cascade ON UPDATE no action;
      END IF;
    END $$;
  `)
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "users_texts_order_parent"
      ON "users_texts" USING btree ("order", "parent_id");
  `)
  await db.execute(sql`
    ALTER TABLE "users_texts"
      ADD COLUMN IF NOT EXISTS "locale" varchar NOT NULL DEFAULT 'en';
  `)
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "users_texts_parent_id_path_locale_idx"
      ON "users_texts" USING btree ("parent_id", "path", "locale");
  `)
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "users_texts_parent_id_path_locale_order_unique"
      ON "users_texts" USING btree ("parent_id", "path", "locale", "order");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP INDEX IF EXISTS "users_texts_parent_id_path_locale_order_unique";
  `)
  await db.execute(sql`
    DROP INDEX IF EXISTS "users_texts_parent_id_path_locale_idx";
  `)
  await db.execute(sql`
    ALTER TABLE "users_texts"
      DROP COLUMN IF EXISTS "locale";
  `)
}
