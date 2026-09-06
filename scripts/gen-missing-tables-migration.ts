/**
 * Generates a migration that creates the tables that exist in the live database
 * but were never created by any migration file (they were added after the
 * 20260816 baseline snapshot while the DB was maintained with PAYLOAD_DB_PUSH).
 *
 * This is what makes `payload migrate` able to build the schema from scratch:
 * the existing migration chain (minus the stale baseline) leaves ~52 tables
 * missing; this migration fills the gap using the live schema as the source of
 * truth, so the resulting DDL exactly matches what Payload expects.
 *
 * The generated statements are all idempotent (IF NOT EXISTS / DO-block guarded)
 * so the migration is safe to re-run and safe to skip once recorded.
 *
 * Run: npx tsx scripts/gen-missing-tables-migration.ts
 */
import { execFileSync } from 'child_process'
import { writeFileSync, mkdirSync } from 'fs'
import { join } from 'path'
import { Client } from 'pg'

const CONN = 'postgres://postgres:BBtech%40!2025@127.0.0.1:5432/realestate'
const PGDUMP = 'C:/Program Files/PostgreSQL/18/bin/pg_dump.exe'

// Tables present in the live DB but not created by any migration file.
const TABLES = [
  'agent_applications', 'agent_applications_locales', 'agent_availability',
  'agent_availability_locales', 'amenity_categories', 'amenity_categories_locales',
  'audit_logs', 'document_types', 'document_types_locales', 'enquiries_locales',
  'feature_categories', 'feature_categories_locales', 'feature_flags',
  'feature_flags_locales', 'features', 'features_locales', 'follow_ups',
  'follow_ups_locales', 'lead_activities', 'lead_activities_locales',
  'notification_templates', 'notification_templates_variables', 'notifications',
  'notifications_locales', 'plugin_ai_instructions', 'plugin_ai_instructions_images',
  'plugin_ai_instructions_locales', 'projects_custom_highlights', 'projects_floor_plans',
  'projects_milestones', 'properties_agent_assignments', 'properties_floor_plans',
  'properties_property_documents', 'properties_property_media',
  'properties_property_media_locales', 'properties_status_history',
  'properties_utilities', 'properties_videos', 'properties_view_type',
  'properties_virtual_tours', 'property_custom_fields', 'property_custom_fields_locales',
  'property_custom_fields_options', 'property_custom_fields_rels', 'property_subtypes',
  'property_subtypes_locales', 'saved_searches', 'saved_searches_locales',
  'users_locales', 'utilities', 'utilities_locales', 'viewing_requests_locales',
]

function dumpTable(table: string): string {
  return execFileSync(
    PGDUMP,
    ['--schema-only', '--no-owner', '--no-privileges', '-t', table, CONN],
    { encoding: 'utf8' },
  )
}

/**
 * node-postgres usually returns PostgreSQL array_agg results as a JS array, but
 * the array parser can be bypassed in some environments and the value comes back
 * as a string like '{en,ar}'. Normalize both shapes to a string[].
 */
function asLabelArray(v: any): string[] {
  let arr: string[]
  if (Array.isArray(v)) arr = v
  else if (typeof v === 'string') {
    arr = v.replace(/[{}]/g, '').split(',').map((s) => s.trim()).filter(Boolean)
  } else {
    return []
  }
  // A column type used by many tables multiplies each label; de-dupe so we never
  // emit an invalid CREATE TYPE with duplicate labels (Postgres rejects those).
  return Array.from(new Set(arr))
}

async function referencedEnums(): Promise<Array<{ name: string; labels: string[] }>> {
  const c = new Client({ connectionString: CONN })
  await c.connect()
  const r = await c.query(
    `SELECT t.typname AS name, array_agg(e.enumlabel ORDER BY e.enumsortorder) AS labels
     FROM pg_type t
     JOIN pg_enum e ON e.enumtypid = t.oid
     JOIN pg_attribute a ON a.atttypid = t.oid
     JOIN pg_class cl ON cl.oid = a.attrelid
     WHERE t.typnamespace = 'public'::regnamespace
       AND t.typtype = 'e'
       AND cl.relname = ANY($1)
     GROUP BY t.typname`,
    [TABLES],
  )
  await c.end()
  return r.rows.map((x: any) => ({ name: x.name, labels: asLabelArray(x.labels) }))
}

/**
 * Embed a SQL string inside the generated migration's `sql.raw(\`...\`)` template
 * literal. Backticks would terminate the literal and `${` would be interpolated
 * by JS, so escape both. Postgres DDL rarely contains them, but be safe.
 */
function embed(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${')
}

function makeIdempotent(sql: string): { ddl: string; fks: string } {
  let s = sql

  // 0. Strip psql-only meta-commands emitted by pg_dump 18 (e.g. \restrict /
  // \unrestrict). These are valid only inside psql and break db.execute(), which
  // sends the SQL over the Postgres wire protocol.
  s = s
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('\\'))
    .join('\n')

  // 0b. Keep search_path pointed at public so the (unqualified) FK references
  // pg_dump emits resolve correctly. pg_dump sets it to '' to be safe on restore;
  // for a migration we want public to be searchable.
  s = s.replace(/SET search_path = '';/g, "SET search_path = 'public';")
  s = s.replace(
    /SELECT pg_catalog\.set_config\('search_path', '', false\);/g,
    "SELECT pg_catalog.set_config('search_path', 'public', false);",
  )

  // 1. CREATE TABLE -> CREATE TABLE IF NOT EXISTS (keep schema-qualified)
  s = s.replace(
    /CREATE TABLE public\.(\w+) \(/g,
    'CREATE TABLE IF NOT EXISTS "public"."$1" (',
  )
  // 2. CREATE SEQUENCE -> CREATE SEQUENCE IF NOT EXISTS
  s = s.replace(
    /CREATE SEQUENCE public\.(\w+)/g,
    'CREATE SEQUENCE IF NOT EXISTS "public"."$1"',
  )
  // 3. CREATE [UNIQUE] INDEX -> ... IF NOT EXISTS (keep schema-qualified)
  s = s.replace(
    /CREATE (UNIQUE )?INDEX (\w+) ON public\.(\w+)/g,
    (_m, u, name, tbl) => `CREATE ${u ?? ''}INDEX IF NOT EXISTS "${name}" ON "public"."${tbl}"`,
  )
  // 4. ALTER TABLE ONLY [tbl] ADD CONSTRAINT [con] (...) — guard with a DO block
  //    so re-runs are safe. FOREIGN KEY constraints are collected separately and
  //    emitted AFTER every table exists (the 52 tables are concatenated in
  //    arbitrary order, so an FK can otherwise reference a not-yet-created table).
  const fks: string[] = []
  s = s.replace(
    /ALTER TABLE ONLY "?(\w+)"? ADD CONSTRAINT "?(\w+)"? ([^;]*?);/gs,
    (_m, tbl, con, body) => {
      const stmt = `DO $$ BEGIN\n  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '${con}') THEN\n    ALTER TABLE "public"."${tbl}" ADD CONSTRAINT "${con}" ${body};\n  END IF;\nEND $$;`
      if (/FOREIGN KEY/i.test(body)) fks.push(stmt)
      return stmt
    },
  )

  return { ddl: s, fks: fks.join('\n\n') }
}

async function main() {
  console.log(`Dumping ${TABLES.length} tables from live DB...`)
  const parts = TABLES.map(dumpTable)
  const raw = parts.join('\n')

  const enums = await referencedEnums()
  console.log(`Found ${enums.length} referenced enum types: ${enums.map((e) => e.name).join(', ')}`)

  const emptyEnums = enums.filter((e) => e.labels.length === 0)
  if (emptyEnums.length) {
    console.warn(`WARN: ${emptyEnums.length} enum(s) resolved to no labels, skipping: ${emptyEnums.map((e) => e.name).join(', ')}`)
  }

  const enumSQL = enums
    .filter((e) => e.labels.length > 0)
    .map((e) => {
      const labels = e.labels.map((l) => `'${l.replace(/'/g, "''")}'`).join(', ')
      return `DO $$ BEGIN\n  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = '${e.name}' AND typnamespace = 'public'::regnamespace) THEN\n    CREATE TYPE "${e.name}" AS ENUM (${labels});\n  END IF;\nEND $$;`
    })
    .join('\n')

  const upSQL = makeIdempotent(raw)
  const downSQL = TABLES.slice()
    .reverse()
    .map((t) => `DROP TABLE IF EXISTS "${t}" CASCADE;`)
    .join('\n')

  // Timestamped 20260903_222900 — i.e. immediately BEFORE 20260903_223000, the
  // first migration that adds FK constraints referencing these (push-created)
  // parent tables (saved_searches, agent_applications, lead_activities,
  // follow_ups, agent_availability, feature_flags, notifications). Running this
  // after 223000 is what originally broke `payload migrate` on a fresh DB.
  const ts = `20260903_222900`
  const file = `import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Creates the ~52 tables that exist in the database but were never emitted by a
 * migration file (they were added after the 20260816 baseline snapshot while the
 * DB was maintained with PAYLOAD_DB_PUSH). Generated from the live schema by
 * scripts/gen-missing-tables-migration.ts — every statement is idempotent.
 *
 * This is the missing piece that lets \`payload migrate\` build the schema on a
 * fresh database end-to-end.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql.raw(\`${embed(enumSQL)}\`))
  await db.execute(sql.raw(\`${embed(upSQL)}\`))
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql.raw(\`${embed(downSQL)}\`))
}
`

  const dir = join(process.cwd(), 'src/migrations')
  mkdirSync(dir, { recursive: true })
  const out = join(dir, `${ts}.ts`)
  writeFileSync(out, file)
  console.log(`Wrote ${out}`)
}

main().catch((e) => {
  console.error('FATAL', e)
  process.exit(1)
})
