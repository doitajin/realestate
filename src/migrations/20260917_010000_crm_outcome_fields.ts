import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * CRM pipeline outcome + follow-up type fields (spec §41, §46-49, §60, §63).
 *
 * enquiries:
 *   - lost_reason   — why a lead was lost (select, only shown when status=lost)
 *   - lost_at       — stamped by the beforeChange hook on the →lost transition
 *   - converted_at  — stamped by the beforeChange hook on the →converted transition
 *   - duplicate_of_id — self-FK set by duplicate detection (same contact + same
 *                     property/project within 30 days), shown in the internal
 *                     tab. Payload names relationship FK columns `<field>_id`.
 *
 * follow_ups:
 *   - type — follow-up medium (call/email/whatsapp/visit/other)
 *
 * Idempotent: ADD COLUMN IF NOT EXISTS, guarded index and FK creation, so it
 * is a no-op on databases that already have the columns (fresh push or a
 * re-run through `payload migrate`).
 */

export function upStatements(): string[] {
  return [
    `ALTER TABLE "enquiries" ADD COLUMN IF NOT EXISTS "lost_reason" varchar;`,
    `ALTER TABLE "enquiries" ADD COLUMN IF NOT EXISTS "lost_at" timestamp;`,
    `ALTER TABLE "enquiries" ADD COLUMN IF NOT EXISTS "converted_at" timestamp;`,
    // Payload names relationship FK columns "<field>_id".
    `ALTER TABLE "enquiries" ADD COLUMN IF NOT EXISTS "duplicate_of_id" integer;`,

    `CREATE INDEX IF NOT EXISTS "enquiries_duplicate_of_id_idx" ON "enquiries" USING btree ("duplicate_of_id");`,

    `
    DO $$ BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'enquiries_duplicate_of_id_enquiries_id_fk'
      ) THEN
        ALTER TABLE "enquiries"
          ADD CONSTRAINT "enquiries_duplicate_of_id_enquiries_id_fk"
          FOREIGN KEY ("duplicate_of_id") REFERENCES "public"."enquiries"("id")
          ON DELETE SET NULL ON UPDATE NO ACTION;
      END IF;
    END $$;
    `,

    `ALTER TABLE "follow_ups" ADD COLUMN IF NOT EXISTS "type" varchar DEFAULT 'call';`,
  ]
}

export function downStatements(): string[] {
  return [
    `
    DO $$ BEGIN
      IF EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'enquiries_duplicate_of_id_enquiries_id_fk'
      ) THEN
        ALTER TABLE "enquiries" DROP CONSTRAINT "enquiries_duplicate_of_id_enquiries_id_fk";
      END IF;
    END $$;
    `,
    `DROP INDEX IF EXISTS "enquiries_duplicate_of_id_idx";`,
    `ALTER TABLE "enquiries" DROP COLUMN IF EXISTS "duplicate_of_id";`,
    `ALTER TABLE "enquiries" DROP COLUMN IF EXISTS "converted_at";`,
    `ALTER TABLE "enquiries" DROP COLUMN IF EXISTS "lost_at";`,
    `ALTER TABLE "enquiries" DROP COLUMN IF EXISTS "lost_reason";`,
    `ALTER TABLE "follow_ups" DROP COLUMN IF EXISTS "type";`,
  ]
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  for (const statement of upStatements()) {
    await db.execute(sql.raw(statement))
  }
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  for (const statement of downStatements()) {
    await db.execute(sql.raw(statement))
  }
}
