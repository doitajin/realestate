import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Syncs `users` columns that existed only in the drizzle-push dev database and
 * were missing from the migration chain:
 *
 *  - property preferences: `buy_rent_preference`, `budget_min`, `budget_max`
 *    (+ backing enums); `preferred_locations` needs no column — it is a
 *    localized hasMany text field stored in `users_texts` / `users_locales`
 *  - auth/session era fields that predate the baseline snapshot's evolution:
 *    `data_scope`, `mfa_enabled`, `mfa_secret`, `email_verified`,
 *    `email_verification_token`, `email_verification_expires`
 *  - `users_locales` table — required by every localized users field
 *    (name/phone/timezone) but never created by any migration
 *  - `users.name` is no longer written by Payload (localized → lives in
 *    `users_locales`), so its NOT NULL constraint would break inserts on a
 *    freshly migrated database; relaxed to nullable
 *
 * Hand-written (same reason as 20260908_180000): `payload migrate:create`
 * diffs the whole database and opens interactive prompts for unrelated enums.
 *
 * All changes are idempotent so re-running is safe.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  // ── 1. Enums ─────────────────────────────────────────────────────────────
  const enums: Array<[string, string]> = [
    ['enum_users_data_scope', "'all', 'assigned_only'"],
    ['enum_users_buy_rent_preference', "'buy', 'rent', 'either'"],
  ]
  // `_locales` is the baseline name, `enum__locales` what drizzle push creates;
  // cover both so the chain works on baseline-migrated and pushed databases.
  enums.push(['enum__locales', "'en', 'ar'"])

  for (const [name, values] of enums) {
    await db.execute(sql.raw(`
      DO $$ BEGIN
        CREATE TYPE "public"."${name}" AS ENUM (${values});
      EXCEPTION WHEN duplicate_object THEN null;
      END $$;
    `))
  }

  // ── 2. Missing users columns ─────────────────────────────────────────────
  await db.execute(sql.raw(`
    ALTER TABLE "users"
      ADD COLUMN IF NOT EXISTS "data_scope" "enum_users_data_scope" DEFAULT 'all',
      ADD COLUMN IF NOT EXISTS "buy_rent_preference" "enum_users_buy_rent_preference" DEFAULT 'buy',
      ADD COLUMN IF NOT EXISTS "budget_min" numeric,
      ADD COLUMN IF NOT EXISTS "budget_max" numeric,
      ADD COLUMN IF NOT EXISTS "mfa_enabled" boolean DEFAULT false,
      ADD COLUMN IF NOT EXISTS "mfa_secret" varchar,
      ADD COLUMN IF NOT EXISTS "email_verified" boolean DEFAULT false,
      ADD COLUMN IF NOT EXISTS "email_verification_token" varchar,
      ADD COLUMN IF NOT EXISTS "email_verification_expires" timestamp(3) with time zone;
  `))

  // ── 3. users_locales (storage for localized users fields) ────────────────
  await db.execute(sql.raw(`
    CREATE TABLE IF NOT EXISTS "users_locales" (
      "id" serial PRIMARY KEY NOT NULL,
      "name" varchar NOT NULL,
      "phone" varchar,
      "timezone" varchar DEFAULT 'Asia/Muscat',
      "_locale" "enum__locales" NOT NULL,
      "_parent_id" integer NOT NULL
    );
  `))
  await db.execute(sql.raw(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'users_locales_parent_id_fk'
      ) THEN
        ALTER TABLE "users_locales"
          ADD CONSTRAINT "users_locales_parent_id_fk"
          FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id")
          ON DELETE cascade ON UPDATE no action;
      END IF;
    END $$;
  `))
  await db.execute(sql.raw(`
    CREATE UNIQUE INDEX IF NOT EXISTS "users_locales_locale_parent_id_unique"
      ON "users_locales" USING btree ("_locale", "_parent_id");
  `))

  // ── 4. users.name is localized now; base column must be nullable ─────────
  // Column may already have been dropped by drizzle push (localized move) —
  // only relax the constraint when the column still exists.
  await db.execute(sql.raw(`
    DO $$
    BEGIN
      IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'users' AND column_name = 'name'
      ) THEN
        ALTER TABLE "users" ALTER COLUMN "name" DROP NOT NULL;
      END IF;
    END $$;
  `))
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql.raw(`
    ALTER TABLE "users"
      DROP COLUMN IF EXISTS "email_verification_expires",
      DROP COLUMN IF EXISTS "email_verification_token",
      DROP COLUMN IF EXISTS "email_verified",
      DROP COLUMN IF EXISTS "mfa_secret",
      DROP COLUMN IF EXISTS "mfa_enabled",
      DROP COLUMN IF EXISTS "budget_max",
      DROP COLUMN IF EXISTS "budget_min",
      DROP COLUMN IF EXISTS "buy_rent_preference",
      DROP COLUMN IF EXISTS "data_scope";
  `))
}
