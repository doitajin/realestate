import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(
    sql.raw(`ALTER TABLE IF EXISTS "site_settings" ADD COLUMN IF NOT EXISTS "currency_default_country" varchar;`),
  )
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql.raw(`ALTER TABLE IF EXISTS "site_settings" DROP COLUMN IF EXISTS "currency_default_country";`))
}
