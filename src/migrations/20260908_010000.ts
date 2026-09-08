import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Oman regulatory compliance schema (docs/oman-regulatory-compliance-audit.md).
 *
 * Adds:
 *  - `site_settings.legal_*`            — controller identity + DPO + policy version (PDPL §1.2/§1.4)
 *  - `agents.license_expiry_date`       — Royal Decree 79/2025 brokerage licence validity (§2.1)
 *  - `developers.developer_license_number` / `license_expiry_date`                     (§2.2)
 *  - `projects.escrow_*` / `mohup_registration_number` — off-plan escrow disclosure    (§2.2)
 *  - `enquiries.consent_*`              — verifiable consent record                     (§1.1)
 *  - `users.consent_*` / `deletion_requested_at` — consent + erasure lifecycle          (§1.1/§1.3)
 *  - new tables `consent_logs`, `breach_logs`, `data_subject_requests`                 (§1.1/§1.3/§1.5)
 *
 * Written by hand (same reason as the reviews migration): `payload migrate:create`
 * diffs the whole database and opens interactive prompts for unrelated enums.
 *
 * Everything is idempotent (`IF NOT EXISTS`) so re-running is safe.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  // ── 1. Enums ────────────────────────────────────────────────────────────
  const enums: Array<[string, string]> = [
    [
      'enum_consent_logs_purpose',
      "'essential', 'marketing', 'data_sharing', 'ai_processing', 'analytics'",
    ],
    ['enum_breach_logs_severity', "'low', 'medium', 'high', 'critical'"],
    [
      'enum_breach_logs_status',
      "'open', 'assessing', 'regulator_notified', 'subjects_notified', 'closed'",
    ],
    [
      'enum_data_subject_requests_type',
      "'access', 'correction', 'deletion', 'portability', 'restriction'",
    ],
    [
      'enum_data_subject_requests_status',
      "'received', 'in_progress', 'completed', 'refused'",
    ],
    [
      'enum_data_subject_requests_channel',
      "'self_service', 'email', 'phone', 'in_person'",
    ],
  ]

  for (const [name, values] of enums) {
    await db.execute(sql.raw(`
      DO $$ BEGIN
        CREATE TYPE "public"."${name}" AS ENUM (${values});
      EXCEPTION WHEN duplicate_object THEN null;
      END $$;
    `))
  }

  // ── 2. New columns on existing tables ───────────────────────────────────
  await db.execute(sql.raw(`
    ALTER TABLE "site_settings"
      ADD COLUMN IF NOT EXISTS "legal_company_cr_number" varchar,
      ADD COLUMN IF NOT EXISTS "legal_registered_address" varchar,
      ADD COLUMN IF NOT EXISTS "legal_dpo_name" varchar,
      ADD COLUMN IF NOT EXISTS "legal_dpo_email" varchar,
      ADD COLUMN IF NOT EXISTS "legal_dpo_phone" varchar,
      ADD COLUMN IF NOT EXISTS "legal_privacy_policy_version" varchar DEFAULT '1.0',
      ADD COLUMN IF NOT EXISTS "legal_privacy_policy_updated_at" timestamp(3) with time zone;

    ALTER TABLE "agents"
      ADD COLUMN IF NOT EXISTS "license_expiry_date" timestamp(3) with time zone;

    ALTER TABLE "developers"
      ADD COLUMN IF NOT EXISTS "developer_license_number" varchar,
      ADD COLUMN IF NOT EXISTS "license_expiry_date" timestamp(3) with time zone;

    ALTER TABLE "projects"
      ADD COLUMN IF NOT EXISTS "escrow_bank" varchar,
      ADD COLUMN IF NOT EXISTS "escrow_account_number" varchar,
      ADD COLUMN IF NOT EXISTS "mohup_registration_number" varchar;

    ALTER TABLE "enquiries"
      ADD COLUMN IF NOT EXISTS "consent_privacy_accepted" boolean DEFAULT false,
      ADD COLUMN IF NOT EXISTS "consent_share_with_partners" boolean DEFAULT false,
      ADD COLUMN IF NOT EXISTS "consent_marketing_opt_in" boolean DEFAULT false,
      ADD COLUMN IF NOT EXISTS "consent_ai_processing_accepted" boolean DEFAULT false,
      ADD COLUMN IF NOT EXISTS "consent_policy_version" varchar,
      ADD COLUMN IF NOT EXISTS "consent_consented_at" timestamp(3) with time zone;

    ALTER TABLE "users"
      ADD COLUMN IF NOT EXISTS "consent_policy_version" varchar,
      ADD COLUMN IF NOT EXISTS "consent_consented_at" timestamp(3) with time zone,
      ADD COLUMN IF NOT EXISTS "consent_marketing_opt_in" boolean DEFAULT false,
      ADD COLUMN IF NOT EXISTS "deletion_requested_at" timestamp(3) with time zone;
  `))

  // ── 3. consent_logs ─────────────────────────────────────────────────────
  await db.execute(sql.raw(`
    CREATE TABLE IF NOT EXISTS "consent_logs" (
      "id" serial PRIMARY KEY NOT NULL,
      "subject_id" integer,
      "email" varchar,
      "purpose" "enum_consent_logs_purpose" NOT NULL,
      "granted" boolean NOT NULL,
      "policy_version" varchar,
      "source" varchar,
      "related_enquiry_id" integer,
      "ip_address" varchar,
      "user_agent" varchar,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );
  `))

  // ── 4. breach_logs ──────────────────────────────────────────────────────
  await db.execute(sql.raw(`
    CREATE TABLE IF NOT EXISTS "breach_logs" (
      "id" serial PRIMARY KEY NOT NULL,
      "reference" varchar,
      "reported_by_id" integer,
      "detected_at" timestamp(3) with time zone NOT NULL,
      "occurred_at" timestamp(3) with time zone,
      "due_at" timestamp(3) with time zone,
      "severity" "enum_breach_logs_severity" DEFAULT 'medium' NOT NULL,
      "status" "enum_breach_logs_status" DEFAULT 'open' NOT NULL,
      "description" varchar NOT NULL,
      "data_categories" varchar,
      "affected_estimate" numeric,
      "risk_assessment" varchar,
      "containment_actions" varchar,
      "regulator_notified_at" timestamp(3) with time zone,
      "regulator_reference" varchar,
      "subjects_notified_at" timestamp(3) with time zone,
      "notification_method" varchar,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );
  `))

  // ── 5. data_subject_requests ────────────────────────────────────────────
  await db.execute(sql.raw(`
    CREATE TABLE IF NOT EXISTS "data_subject_requests" (
      "id" serial PRIMARY KEY NOT NULL,
      "reference" varchar,
      "subject_id" integer,
      "email" varchar,
      "type" "enum_data_subject_requests_type" NOT NULL,
      "status" "enum_data_subject_requests_status" DEFAULT 'received' NOT NULL,
      "channel" "enum_data_subject_requests_channel" DEFAULT 'self_service',
      "due_at" timestamp(3) with time zone,
      "details" varchar,
      "handled_by_id" integer,
      "completed_at" timestamp(3) with time zone,
      "outcome" varchar,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );
  `))

  // ── 6. Foreign keys ─────────────────────────────────────────────────────
  const foreignKeys: Array<[string, string, string, string]> = [
    ['consent_logs_subject_id_users_id_fk', 'consent_logs', 'subject_id', 'users'],
    ['consent_logs_related_enquiry_id_enquiries_id_fk', 'consent_logs', 'related_enquiry_id', 'enquiries'],
    ['breach_logs_reported_by_id_users_id_fk', 'breach_logs', 'reported_by_id', 'users'],
    ['data_subject_requests_subject_id_users_id_fk', 'data_subject_requests', 'subject_id', 'users'],
    ['data_subject_requests_handled_by_id_users_id_fk', 'data_subject_requests', 'handled_by_id', 'users'],
  ]

  for (const [name, table, column, ref] of foreignKeys) {
    await db.execute(sql.raw(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '${name}') THEN
          ALTER TABLE "${table}"
            ADD CONSTRAINT "${name}"
            FOREIGN KEY ("${column}") REFERENCES "public"."${ref}"("id")
            ON DELETE set null ON UPDATE no action;
        END IF;
      END $$;
    `))
  }

  // ── 7. Indexes ──────────────────────────────────────────────────────────
  await db.execute(sql.raw(`
    CREATE INDEX IF NOT EXISTS "consent_logs_subject_idx"     ON "consent_logs" USING btree ("subject_id");
    CREATE INDEX IF NOT EXISTS "consent_logs_email_idx"       ON "consent_logs" USING btree ("email");
    CREATE INDEX IF NOT EXISTS "consent_logs_purpose_idx"     ON "consent_logs" USING btree ("purpose");
    CREATE INDEX IF NOT EXISTS "consent_logs_created_at_idx"  ON "consent_logs" USING btree ("created_at");
    CREATE INDEX IF NOT EXISTS "consent_logs_updated_at_idx"  ON "consent_logs" USING btree ("updated_at");

    CREATE INDEX IF NOT EXISTS "breach_logs_detected_at_idx"  ON "breach_logs" USING btree ("detected_at");
    CREATE INDEX IF NOT EXISTS "breach_logs_due_at_idx"       ON "breach_logs" USING btree ("due_at");
    CREATE INDEX IF NOT EXISTS "breach_logs_severity_idx"     ON "breach_logs" USING btree ("severity");
    CREATE INDEX IF NOT EXISTS "breach_logs_status_idx"       ON "breach_logs" USING btree ("status");
    CREATE INDEX IF NOT EXISTS "breach_logs_created_at_idx"   ON "breach_logs" USING btree ("created_at");
    CREATE INDEX IF NOT EXISTS "breach_logs_updated_at_idx"   ON "breach_logs" USING btree ("updated_at");

    CREATE INDEX IF NOT EXISTS "data_subject_requests_subject_idx"    ON "data_subject_requests" USING btree ("subject_id");
    CREATE INDEX IF NOT EXISTS "data_subject_requests_email_idx"      ON "data_subject_requests" USING btree ("email");
    CREATE INDEX IF NOT EXISTS "data_subject_requests_type_idx"       ON "data_subject_requests" USING btree ("type");
    CREATE INDEX IF NOT EXISTS "data_subject_requests_status_idx"     ON "data_subject_requests" USING btree ("status");
    CREATE INDEX IF NOT EXISTS "data_subject_requests_due_at_idx"     ON "data_subject_requests" USING btree ("due_at");
    CREATE INDEX IF NOT EXISTS "data_subject_requests_created_at_idx" ON "data_subject_requests" USING btree ("created_at");
    CREATE INDEX IF NOT EXISTS "data_subject_requests_updated_at_idx" ON "data_subject_requests" USING btree ("updated_at");
  `))
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql.raw(`
    ALTER TABLE "users"
      DROP COLUMN IF EXISTS "deletion_requested_at",
      DROP COLUMN IF EXISTS "consent_marketing_opt_in",
      DROP COLUMN IF EXISTS "consent_consented_at",
      DROP COLUMN IF EXISTS "consent_policy_version";

    ALTER TABLE "enquiries"
      DROP COLUMN IF EXISTS "consent_consented_at",
      DROP COLUMN IF EXISTS "consent_policy_version",
      DROP COLUMN IF EXISTS "consent_ai_processing_accepted",
      DROP COLUMN IF EXISTS "consent_marketing_opt_in",
      DROP COLUMN IF EXISTS "consent_share_with_partners",
      DROP COLUMN IF EXISTS "consent_privacy_accepted";

    ALTER TABLE "projects"
      DROP COLUMN IF EXISTS "mohup_registration_number",
      DROP COLUMN IF EXISTS "escrow_account_number",
      DROP COLUMN IF EXISTS "escrow_bank";

    ALTER TABLE "developers"
      DROP COLUMN IF EXISTS "license_expiry_date",
      DROP COLUMN IF EXISTS "developer_license_number";

    ALTER TABLE "agents" DROP COLUMN IF EXISTS "license_expiry_date";

    ALTER TABLE "site_settings"
      DROP COLUMN IF EXISTS "legal_privacy_policy_updated_at",
      DROP COLUMN IF EXISTS "legal_privacy_policy_version",
      DROP COLUMN IF EXISTS "legal_dpo_phone",
      DROP COLUMN IF EXISTS "legal_dpo_email",
      DROP COLUMN IF EXISTS "legal_dpo_name",
      DROP COLUMN IF EXISTS "legal_registered_address",
      DROP COLUMN IF EXISTS "legal_company_cr_number";

    DROP TABLE IF EXISTS "data_subject_requests" CASCADE;
    DROP TABLE IF EXISTS "breach_logs" CASCADE;
    DROP TABLE IF EXISTS "consent_logs" CASCADE;

    DROP TYPE IF EXISTS "public"."enum_data_subject_requests_channel" CASCADE;
    DROP TYPE IF EXISTS "public"."enum_data_subject_requests_status" CASCADE;
    DROP TYPE IF EXISTS "public"."enum_data_subject_requests_type" CASCADE;
    DROP TYPE IF EXISTS "public"."enum_breach_logs_status" CASCADE;
    DROP TYPE IF EXISTS "public"."enum_breach_logs_severity" CASCADE;
    DROP TYPE IF EXISTS "public"."enum_consent_logs_purpose" CASCADE;
  `))
}
