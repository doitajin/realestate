import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Converts `site_settings.ai_model` from a Postgres ENUM to `varchar`.
 *
 * ── Why ────────────────────────────────────────────────────────────────────
 * The field was declared as a Payload `select`, and the postgres adapter maps a
 * `select` to a real Postgres enum (`enum_<table>_<column>`) built from the
 * declared `options`. Only the "automatic default" placeholder was declared —
 * `options: [{ label: '…', value: '' }]` — because the actual choices are
 * discovered live from the provider by `components/admin/AIModelSelect.tsx` via
 * `/api/ai/models`. The field's custom `validate` accepted any non-empty
 * string, so the admin happily submitted `gemini-3-flash-preview` and the
 * INSERT died on the database:
 *
 *   error: invalid input value for enum enum_site_settings_ai_model:
 *          "gemini-3-flash-preview"
 *
 * No `validate`, hook or `typescriptSchema` can widen a Postgres enum: the
 * constraint lives in the database, not in Payload. The field is now `text`
 * (see `src/globals/SiteSettings.ts`), which push maps to an unbounded
 * `varchar`, and this migration converts the existing column to match.
 *
 * ── Idempotent, and safe on a fresh database ───────────────────────────────
 * Both statements are guarded: the ALTER only fires while the column is still
 * the enum, and the DROP only fires once no column references the type. Running
 * this on a database created after the config change (where the column is
 * already `varchar`) is a no-op, so it is safe through `payload migrate` too.
 *
 * Apply on the push-managed dev database with
 * `scripts/apply-locale-migration.ts --target ai-model-text`.
 */

const ENUM_TYPE = 'enum_site_settings_ai_model'

export function upStatements(): string[] {
  return [
    // The column type, not the field config, is what rejected the model id.
    // `varchar` with no length is exactly what push generates for a `text`
    // field (compare `legal_company_cr_number`), so dev and a freshly pushed
    // database end up with the same shape.
    //
    // The guard is `<> 'varchar'`, not `= 'enum_…'`: matching only the enum
    // would make the statement a silent no-op on a column that is already
    // `text`, leaving the migration unable to restore its own postcondition.
    // (Found by break-testing `--verify`: the check failed and re-running `up`
    // could not clear it.) The `::text` cast is valid from both the enum and
    // `text`.
    `
    DO $$ BEGIN
      IF EXISTS (
        SELECT 1 FROM information_schema.columns
         WHERE table_schema = 'public'
           AND table_name = 'site_settings'
           AND column_name = 'ai_model'
           AND udt_name <> 'varchar'
      ) THEN
        ALTER TABLE "site_settings"
          ALTER COLUMN "ai_model" TYPE varchar USING "ai_model"::text;
      END IF;
    END $$;
    `,

    // Only droppable once nothing uses it — otherwise Postgres aborts, which is
    // the correct outcome (another column would still depend on the type).
    `
    DO $$ BEGIN
      IF EXISTS (SELECT 1 FROM pg_type WHERE typname = '${ENUM_TYPE}')
         AND NOT EXISTS (
           SELECT 1 FROM pg_attribute a
             JOIN pg_class c ON c.oid = a.attrelid
            WHERE a.atttypid = (SELECT oid FROM pg_type WHERE typname = '${ENUM_TYPE}')
              AND a.attnum > 0
              AND NOT a.attisdropped
         )
      THEN
        DROP TYPE "${ENUM_TYPE}";
      END IF;
    END $$;
    `,
  ]
}

export function downStatements(): string[] {
  return [
    `
    DO $$ BEGIN
      CREATE TYPE "${ENUM_TYPE}" AS ENUM ('');
    EXCEPTION WHEN duplicate_object THEN null;
    END $$;
    `,

    // Deliberately lossy, and documented as such: the old enum could only hold
    // `''`, so a live model id has nowhere to go. Those values become NULL,
    // which the AI resolver already treats as "use DEFAULT_MODELS[provider]".
    // The pre-apply snapshot under `.workbuddy-ai/backups/` holds the real ids.
    `
    DO $$ BEGIN
      IF EXISTS (
        SELECT 1 FROM information_schema.columns
         WHERE table_schema = 'public'
           AND table_name = 'site_settings'
           AND column_name = 'ai_model'
           AND udt_name = 'varchar'
      ) THEN
        ALTER TABLE "site_settings"
          ALTER COLUMN "ai_model" TYPE "${ENUM_TYPE}"
          USING (CASE
                   WHEN "ai_model" IS NULL THEN NULL
                   WHEN "ai_model" = '' THEN ''::"${ENUM_TYPE}"
                   ELSE NULL
                 END);
      END IF;
    END $$;
    `,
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
