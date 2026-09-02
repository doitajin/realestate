import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Media `alt` and `caption` are localized. They were added after the original
 * schema migration, leaving Payload unable to join the required media_locales
 * table when a localized media query runs.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "media_locales" (
      "alt" varchar,
      "caption" varchar,
      "id" serial PRIMARY KEY NOT NULL,
      "_locale" "_locales" NOT NULL,
      "_parent_id" integer NOT NULL
    );
  `)
  await db.execute(sql`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'media_locales_parent_id_fk'
      ) THEN
        ALTER TABLE "media_locales"
          ADD CONSTRAINT "media_locales_parent_id_fk"
          FOREIGN KEY ("_parent_id") REFERENCES "public"."media"("id")
          ON DELETE cascade ON UPDATE no action;
      END IF;
    END $$;
  `)
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "media_locales_locale_parent_id_unique"
      ON "media_locales" USING btree ("_locale", "_parent_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`DROP TABLE IF EXISTS "media_locales" CASCADE;`)
}
