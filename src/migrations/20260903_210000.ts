import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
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
