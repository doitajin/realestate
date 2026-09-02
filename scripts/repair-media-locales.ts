import 'dotenv/config'
import { Client } from 'pg'

const connectionString = process.env.DATABASE_URL

if (!connectionString) {
  throw new Error('DATABASE_URL is required to repair media localization.')
}

const client = new Client({ connectionString })

try {
  await client.connect()
  await client.query('BEGIN')
  await client.query(`
    CREATE TABLE IF NOT EXISTS "media_locales" (
      "alt" varchar,
      "caption" varchar,
      "id" serial PRIMARY KEY NOT NULL,
      "_locale" "_locales" NOT NULL,
      "_parent_id" integer NOT NULL
    );
  `)
  await client.query(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'media_locales_parent_id_fk'
      ) THEN
        ALTER TABLE "media_locales"
          ADD CONSTRAINT "media_locales_parent_id_fk"
          FOREIGN KEY ("_parent_id") REFERENCES "public"."media"("id")
          ON DELETE cascade ON UPDATE no action;
      END IF;
    END $$;
  `)
  await client.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS "media_locales_locale_parent_id_unique"
      ON "media_locales" USING btree ("_locale", "_parent_id");
  `)
  await client.query(`
    INSERT INTO "media_locales" ("alt", "caption", "_locale", "_parent_id")
    SELECT "alt", "caption", 'en', "id"
    FROM "media"
    WHERE "alt" IS NOT NULL OR "caption" IS NOT NULL
    ON CONFLICT ("_locale", "_parent_id") DO NOTHING;
  `)
  const { rows } = await client.query<{ locales: string }>(`
    SELECT to_regclass('public.media_locales')::text AS "locales";
  `)
  await client.query('COMMIT')
  if (rows[0]?.locales !== 'media_locales') {
    throw new Error('media_locales was not created.')
  }
  console.log('media_locales is ready')
} catch (error) {
  await client.query('ROLLBACK')
  throw error
} finally {
  await client.end()
}
