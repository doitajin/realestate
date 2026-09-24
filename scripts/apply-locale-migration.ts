/**
 * Applies a hand-written migration to a **drizzle-push managed** database.
 *
 * The name is historical: it started as the locale-migration applier, but the
 * mechanism (preflight → snapshot → one transaction → row-count diff) is not
 * locale-specific, so non-locale schema fixes are targets here too (see
 * `ai-model-text`, which converts `site_settings.ai_model` from a Postgres enum
 * to `varchar`).
 *
 * Why this exists: `payload_migrations` in the dev database holds a single
 * `dev` / batch `-1` row, which is Payload's marker for "this schema came from
 * drizzle push, not from the migration chain". Running `payload migrate` there
 * would try to replay all 24 migrations from scratch and fail, because their
 * effects are already present. Production, by contrast, is migration-managed
 * and should use `payload migrate` normally.
 *
 * So this script runs the exact same statements as the migration module, via
 * `pg`, without touching the migration bookkeeping.
 *
 * Usage
 *   npx tsx scripts/apply-locale-migration.ts --preflight          # report schema state, change nothing
 *   npx tsx scripts/apply-locale-migration.ts --dry-run            # print statements, change nothing
 *   npx tsx scripts/apply-locale-migration.ts                      # back up, then apply
 *   npx tsx scripts/apply-locale-migration.ts --verify             # assert postconditions only
 *   npx tsx scripts/apply-locale-migration.ts --rollback           # restore data + drop
 *   npx tsx scripts/apply-locale-migration.ts --target ai-model-text
 *
 * `--target` selects the migration module; it defaults to `content-locale`
 * (the original, pre-`--target` behaviour, so bare invocations still work).
 * Every statement is idempotent, so re-running is safe.
 */
import 'dotenv/config'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { Client } from 'pg'
import {
  downStatements as contentLocaleDown,
  upStatements as contentLocaleUp,
} from '../src/migrations/20260915_130500_add_content_locale_tables'
import {
  downStatements as settingsReviewDown,
  EXTEND_LOCALES,
  NEW_LOCALES,
  RELAX_NOT_NULL,
  upStatements as settingsReviewUp,
} from '../src/migrations/20260915_173000_localize_settings_and_review_fields'
import {
  downStatements as aiModelDown,
  upStatements as aiModelUp,
} from '../src/migrations/20260915_213000_ai_model_enum_to_text'
import {
  downStatements as unlocalizeDown,
  UNLOCALIZE,
  upStatements as unlocalizeUp,
} from '../src/migrations/20260924_140000_unlocalize_identity_fields'
import {
  downStatements as localizeSlugsDown,
  LOCALIZE_SLUGS,
  upStatements as localizeSlugsUp,
} from '../src/migrations/20260924_160000_localize_url_slugs'

type Target = {
  /** One-line description shown in the banner. */
  about: string
  up: () => string[]
  down: () => string[]
  /** Every table this migration reads from or writes to (snapshotted). */
  affectedTables: string[]
  /** Tables whose row count must be unchanged by the migration. */
  countChecks: string[]
  /**
   * Tables the migration creates. Used by `--preflight` to show whether the
   * work is still outstanding; absent means "no new tables".
   */
  createdTables?: string[]
  /**
   * Tables the migration **extends** with `ADD COLUMN IF NOT EXISTS`. These
   * must already exist — `IF NOT EXISTS` guards the column, not the table, so a
   * missing table aborts mid-transaction. Checked explicitly for that reason.
   */
  extendTables?: Array<{
    table: string
    columns: string[]
    /** Parent table whose rows are the source of the backfill. */
    parent: string
    /**
     * Whether the migration may synthesise a missing `en` locale row. When
     * `false`, preflight reports how many parent rows would be left behind.
     */
    backfillInsert: boolean
  }>
  /** `[table, column]` pairs that must stop being `NOT NULL`. */
  relaxNotNull?: Array<[string, string]>
  /**
   * `[table, column, expected udt_name]` triples the migration must produce.
   * Reported by `--preflight` (current state, so "already converted" is visible
   * before anything runs) and asserted by `--verify`. Generic because a
   * migration that changes a *column type* — not a locale table — has no
   * `_locales` shape to check.
   */
  columnTypes?: Array<[string, string, string]>
  /**
   * `[table, column]` pairs the migration must **remove**. The inverse of
   * `columnTypes`: a migration that drops a column otherwise has no way to
   * assert the drop, and "the transaction committed" is not evidence that the
   * shape is right. `--preflight` reports the current state too, so "work still
   * outstanding" is visible before anything runs.
   */
  absentColumns?: Array<[string, string]>
  /** Postgres type names (usually enums) that must no longer exist. */
  absentTypes?: string[]
  /**
   * Data used by `--verify` to check postconditions. Sourced from the migration
   * module itself so the check can never drift from what the migration does.
   */
  verifyData?: {
    newLocales: Array<{ parent: string; parentIdType: 'integer' | 'varchar'; columns: string[] }>
    extendLocales: Array<{ parent: string; columns: string[] }>
    relaxNotNull: Array<[string, string]>
  }
}

const TARGETS: Record<string, Target> = {
  'content-locale': {
    about: '20260915_130500 — content locale tables (developers/projects/properties)',
    up: contentLocaleUp,
    down: contentLocaleDown,
    affectedTables: [
      'developers',
      'developers_locales',
      'projects',
      'projects_locales',
      'projects_custom_highlights',
      'projects_milestones',
      'projects_floor_plans',
      'properties',
      'properties_locales',
      'properties_property_media',
      'properties_property_media_locales',
      'properties_videos',
      'properties_floor_plans',
    ],
    countChecks: [
      'developers',
      'projects',
      'properties',
      'projects_custom_highlights',
      'properties_property_media',
    ],
  },
  'settings-review': {
    about: '20260915_173000 — localize settings globals + reviews/notifications',
    up: settingsReviewUp,
    down: settingsReviewDown,
    affectedTables: [
      'notification_templates',
      'notification_templates_locales',
      'notifications',
      'notifications_locales',
      'reviews',
      'reviews_locales',
      'property_custom_fields',
      'property_custom_fields_locales',
      'property_custom_fields_options',
      'property_custom_fields_options_locales',
      'seo_settings',
      'seo_settings_locales',
      'site_settings',
      'site_settings_locales',
      'site_settings_page_seo',
      'site_settings_page_seo_locales',
    ],
    countChecks: [
      'notification_templates',
      'notifications',
      'reviews',
      'property_custom_fields',
      'property_custom_fields_options',
      'seo_settings',
      'site_settings',
      'site_settings_page_seo',
    ],
    createdTables: [
      'notification_templates_locales',
      'reviews_locales',
      'seo_settings_locales',
      'site_settings_locales',
      'site_settings_page_seo_locales',
      'property_custom_fields_options_locales',
    ],
    extendTables: [
      { table: 'notifications_locales', columns: ['title'], parent: 'notifications', backfillInsert: true },
      {
        table: 'property_custom_fields_locales',
        columns: ['default_value', 'placeholder', 'unit'],
        parent: 'property_custom_fields',
        backfillInsert: false,
      },
    ],
    relaxNotNull: [
      ['notification_templates', 'name'],
      ['notification_templates', 'body'],
      ['notifications', 'title'],
      ['property_custom_fields_options', 'label'],
      ['reviews', 'comment'],
    ],
    verifyData: {
      newLocales: NEW_LOCALES,
      extendLocales: EXTEND_LOCALES,
      relaxNotNull: RELAX_NOT_NULL,
    },
  },
  'ai-model-text': {
    about: '20260915_213000 — site_settings.ai_model: enum → varchar',
    up: aiModelUp,
    down: aiModelDown,
    affectedTables: ['site_settings'],
    countChecks: ['site_settings'],
    columnTypes: [['site_settings', 'ai_model', 'varchar']],
    absentTypes: ['enum_site_settings_ai_model'],
  },
  'unlocalize-identity': {
    about: '20260924_140000 — un-localize phone / website / customer-message fields',
    up: unlocalizeUp,
    down: unlocalizeDown,
    affectedTables: [
      'users',
      'users_locales',
      'agents',
      'agents_locales',
      'agent_applications',
      'agent_applications_locales',
      'developers',
      'developers_locales',
      'enquiries',
      'enquiries_locales',
    ],
    countChecks: ['users', 'agents', 'agent_applications', 'developers', 'enquiries'],
    // Sourced from the migration module so the postcondition check cannot drift
    // from what the migration actually does. Each parent column must exist as
    // `varchar` after the move — before it, every one of them is absent.
    columnTypes: UNLOCALIZE.map(
      (u) => [u.parent, u.column, 'varchar'] as [string, string, string],
    ),
  },
  'localize-slugs': {
    about: '20260924_160000 — localize the four URL-addressed slugs',
    up: localizeSlugsUp,
    down: localizeSlugsDown,
    affectedTables: [
      'properties',
      'properties_locales',
      'projects',
      'projects_locales',
      'developers',
      'developers_locales',
      'locations',
      'locations_locales',
    ],
    countChecks: ['properties', 'projects', 'developers', 'locations'],
    // The locales tables must already exist — `ADD COLUMN IF NOT EXISTS` guards
    // the column, not the table, so a missing table aborts mid-transaction.
    extendTables: LOCALIZE_SLUGS.map((s) => ({
      table: `${s.parent}_locales`,
      columns: [s.column],
      parent: s.parent,
      // Every parent already has an `en` row (verified on the live database:
      // 7/7, 4/4, 5/5, 18/18), so no row is left behind and none is synthesised.
      backfillInsert: false,
    })),
    // Sourced from the migration module so the check cannot drift from what it
    // does. The parent columns are the ones this migration removes.
    absentColumns: LOCALIZE_SLUGS.map((s) => [s.parent, s.column] as [string, string]),
    verifyData: {
      newLocales: [],
      extendLocales: LOCALIZE_SLUGS.map((s) => ({
        parent: s.parent,
        columns: [s.column],
      })),
      relaxNotNull: [],
    },
  },
}

const DEFAULT_TARGET = 'content-locale'

/** Reads `--target x` / `--target=x`; falls back to the historical default. */
function resolveTarget(): { name: string; target: Target } {
  const argv = process.argv.slice(2)
  let name = DEFAULT_TARGET
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg.startsWith('--target=')) name = arg.slice('--target='.length)
    else if (arg === '--target') name = argv[++i] ?? ''
  }
  const target = TARGETS[name]
  if (!target) {
    console.error(`Unknown --target "${name}". Known targets:`)
    for (const [key, value] of Object.entries(TARGETS)) console.error(`  ${key.padEnd(18)} ${value.about}`)
    process.exit(2)
  }
  return { name, target }
}

const dryRun = process.argv.includes('--dry-run')
const rollback = process.argv.includes('--rollback')
const preflight = process.argv.includes('--preflight')
const verify = process.argv.includes('--verify')

async function tableExists(client: Client, table: string): Promise<boolean> {
  const { rows } = await client.query(
    `SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name=$1`,
    [table],
  )
  return rows.length > 0
}

/** `null` when the column or table is absent. */
async function isNullable(client: Client, table: string, column: string): Promise<boolean | null> {
  const { rows } = await client.query(
    `SELECT is_nullable FROM information_schema.columns
      WHERE table_schema='public' AND table_name=$1 AND column_name=$2`,
    [table, column],
  )
  return rows.length ? rows[0].is_nullable === 'YES' : null
}

async function columnExists(client: Client, table: string, column: string): Promise<boolean> {
  const { rows } = await client.query(
    `SELECT 1 FROM information_schema.columns
      WHERE table_schema='public' AND table_name=$1 AND column_name=$2`,
    [table, column],
  )
  return rows.length > 0
}

/**
 * The column's `udt_name` — the exact type identity, not the `data_type`
 * bucket. That distinction matters here: a Postgres enum reports
 * `data_type = 'USER-DEFINED'`, so only `udt_name` tells you *which* type, and
 * therefore whether the column is still an enum or already a varchar.
 */
async function columnType(
  client: Client,
  table: string,
  column: string,
): Promise<string | null> {
  const { rows } = await client.query(
    `SELECT udt_name FROM information_schema.columns
      WHERE table_schema='public' AND table_name=$1 AND column_name=$2`,
    [table, column],
  )
  return rows.length ? (rows[0].udt_name as string) : null
}

async function typeExists(client: Client, typeName: string): Promise<boolean> {
  const { rows } = await client.query(`SELECT 1 FROM pg_type WHERE typname = $1`, [typeName])
  return rows.length > 0
}

async function snapshot(client: Client, target: Target, label: string): Promise<string> {
  const dir = join('.workbuddy-ai', 'backups', label)
  mkdirSync(dir, { recursive: true })

  let total = 0
  for (const table of target.affectedTables) {
    if (!(await tableExists(client, table))) continue
    const { rows } = await client.query(`SELECT * FROM "${table}"`)
    writeFileSync(join(dir, `${table}.json`), JSON.stringify(rows, null, 2), 'utf8')
    total += rows.length
    console.log(`    ${String(rows.length).padStart(5)} rows  ${table}`)
  }
  console.log(`  backup written to ${dir} (${total} rows total)`)
  return dir
}

async function counts(client: Client, target: Target): Promise<Record<string, number>> {
  const out: Record<string, number> = {}
  for (const table of target.countChecks) {
    if (!(await tableExists(client, table))) continue
    const { rows } = await client.query(`SELECT count(*)::int c FROM "${table}"`)
    out[table] = rows[0].c
  }
  return out
}

/**
 * Reports the schema state the migration assumes, so a failed assumption shows
 * up here rather than as a mid-transaction error.
 */
async function reportPreflight(client: Client, name: string, target: Target): Promise<void> {
  console.log(`--- preflight: ${name} ---`)
  console.log(`  ${target.about}\n`)

  let fatal = 0

  if (target.createdTables?.length) {
    console.log('  tables the migration creates:')
    for (const table of target.createdTables) {
      const exists = await tableExists(client, table)
      console.log(`    ${exists ? 'present (idempotent re-run)' : 'absent  (will create)'}  ${table}`)
    }
    console.log('')
  }

  if (target.extendTables?.length) {
    console.log('  tables the migration extends (MUST already exist):')
    for (const { table, columns, parent, backfillInsert } of target.extendTables) {
      if (!(await tableExists(client, table))) {
        console.log(`    MISSING TABLE — would abort  ${table}`)
        fatal++
        continue
      }
      for (const column of columns) {
        const exists = await columnExists(client, table, column)
        console.log(`    ${exists ? 'column present (no-op)' : 'will add column   '}  ${table}.${column}`)
      }

      // Rows with no `en` locale row. Only recoverable when `backfillInsert`.
      if (await tableExists(client, parent)) {
        const { rows } = await client.query(
          `SELECT count(*)::int c FROM "${parent}" p
            WHERE NOT EXISTS (
              SELECT 1 FROM "${table}" l
               WHERE l."_parent_id" = p."id" AND l."_locale" = 'en'
            )`,
        )
        const orphans = rows[0].c
        // Only phrase this as a warning when there is something to warn about:
        // "0 rows — WILL BE LEFT BEHIND" reads as a failure that is not there.
        const note =
          orphans === 0
            ? 'nothing to leave behind'
            : backfillInsert
              ? 'will be created from the parent'
              : 'WILL BE LEFT BEHIND (no source for NOT NULL siblings)'
        console.log(`    ${String(orphans).padStart(5)} ${parent} rows without an 'en' locale row — ${note}`)
      }
    }
    console.log('')
  }

  if (target.relaxNotNull?.length) {
    console.log('  columns to relax from NOT NULL:')
    for (const [table, column] of target.relaxNotNull) {
      const nullable = await isNullable(client, table, column)
      const state =
        nullable === null ? 'column/table MISSING' : nullable ? 'already nullable (no-op)' : 'NOT NULL (will relax)'
      console.log(`    ${state.padEnd(26)}  ${table}.${column}`)
    }
    console.log('')
  }

  if (target.columnTypes?.length || target.absentTypes?.length || target.absentColumns?.length) {
    console.log('  column types the migration must produce:')
    for (const [table, column, expected] of target.columnTypes ?? []) {
      const actual = await columnType(client, table, column)
      const state =
        actual === null
          ? 'column/table MISSING'
          : actual === expected
            ? `already ${actual} (no-op)`
            : `${actual} (will convert to ${expected})`
      console.log(`    ${state.padEnd(34)}  ${table}.${column}`)
    }
    for (const [table, column] of target.absentColumns ?? []) {
      const present = await columnExists(client, table, column)
      console.log(
        `    ${(present ? 'column present (will drop)' : 'column absent (no-op)').padEnd(34)}  ${table}.${column}`,
      )
    }
    for (const typeName of target.absentTypes ?? []) {
      const present = await typeExists(client, typeName)
      console.log(
        `    ${(present ? 'type present (will drop)' : 'type absent (no-op)').padEnd(34)}  ${typeName}`,
      )
    }
    console.log('')
  }

  console.log('  row counts (must be unchanged by the migration):')
  for (const [table, count] of Object.entries(await counts(client, target))) {
    console.log(`    ${String(count).padStart(5)}  ${table}`)
  }
  console.log('')

  if (fatal) {
    console.error(`  ${fatal} blocking problem(s) above — do NOT apply until resolved.`)
    process.exitCode = 1
  } else {
    console.log('  all assumptions hold — safe to apply.')
  }
}

/**
 * Checks the migration's postconditions against the live schema and data.
 * Deliberately separate from the apply step: "the transaction committed" is not
 * evidence that the intended shape or content is there.
 */
async function reportVerify(client: Client, name: string, target: Target): Promise<void> {
  console.log(`--- verify: ${name} ---`)
  console.log(`  ${target.about}\n`)

  const data = target.verifyData
  const hasTypeChecks =
    !!target.columnTypes?.length || !!target.absentTypes?.length || !!target.absentColumns?.length
  if (!data && !hasTypeChecks) {
    console.log('  no verification metadata for this target — nothing to check.')
    return
  }

  let failures = 0
  const ok = (msg: string) => console.log(`    ok    ${msg}`)
  const fail = (msg: string) => {
    console.log(`    FAIL  ${msg}`)
    failures++
  }

  // ── column types (migrations that change a type, not a locale table) ─────
  if (hasTypeChecks) {
    console.log('  column types')
    for (const [table, column, expected] of target.columnTypes ?? []) {
      const actual = await columnType(client, table, column)
      if (actual === expected) ok(`${table}.${column} is ${expected}`)
      else fail(`${table}.${column} is ${actual ?? 'MISSING'}, expected ${expected}`)
    }
    for (const [table, column] of target.absentColumns ?? []) {
      if (await columnExists(client, table, column)) fail(`${table}.${column} still exists`)
      else ok(`${table}.${column} dropped`)
    }
    for (const typeName of target.absentTypes ?? []) {
      if (await typeExists(client, typeName)) fail(`type ${typeName} still exists`)
      else ok(`type ${typeName} dropped`)
    }
    console.log('')
  }

  // ── created `_locales` tables: shape, constraints, backfill ──────────────
  // `?? []` rather than an `if (data)` wrapper: a target may declare only type
  // checks, and the sections below must simply contribute nothing then.
  for (const { parent, parentIdType, columns } of data?.newLocales ?? []) {
    const locales = `${parent}_locales`
    console.log(`  ${locales}`)

    if (!(await tableExists(client, locales))) {
      fail('table missing')
      continue
    }

    for (const column of columns) {
      if (await columnExists(client, locales, column)) ok(`column ${column}`)
      else fail(`column ${column} missing`)
    }

    const { rows: pid } = await client.query(
      `SELECT data_type FROM information_schema.columns
        WHERE table_schema='public' AND table_name=$1 AND column_name='_parent_id'`,
      [locales],
    )
    const expected = parentIdType === 'integer' ? 'integer' : 'character varying'
    const actual = pid[0]?.data_type ?? 'MISSING'
    if (actual === expected) ok(`_parent_id ${actual}`)
    else fail(`_parent_id is ${actual}, expected ${expected}`)

    const { rows: fk } = await client.query(
      `SELECT 1 FROM information_schema.table_constraints
        WHERE table_schema='public' AND table_name=$1 AND constraint_type='FOREIGN KEY'`,
      [locales],
    )
    if (fk.length) ok('foreign key present')
    else fail('foreign key missing')

    const { rows: indexes } = await client.query(
      `SELECT indexdef FROM pg_indexes WHERE schemaname='public' AND tablename=$1`,
      [locales],
    )
    const unique = indexes.some(
      (r) => /UNIQUE/i.test(r.indexdef) && /_locale/.test(r.indexdef) && /_parent_id/.test(r.indexdef),
    )
    if (unique) ok('unique index on (_locale, _parent_id)')
    else fail('unique index on (_locale, _parent_id) missing')

    if (!(await tableExists(client, parent))) continue

    const { rows: pair } = await client.query(
      `SELECT (SELECT count(*)::int FROM "${parent}") AS parents,
              (SELECT count(*)::int FROM "${locales}" WHERE "_locale" = 'en') AS en`,
    )
    const { parents, en } = pair[0]
    if (parents === en) ok(`one 'en' row per parent row (${parents})`)
    else fail(`${en} 'en' row(s) for ${parents} parent row(s)`)

    // Every non-NULL parent value must have made it into the locale row.
    const { rows: stranded } = await client.query(
      `SELECT count(*)::int c FROM "${parent}" p
         JOIN "${locales}" l ON l."_parent_id" = p."id" AND l."_locale" = 'en'
        WHERE ${columns.map((c) => `(p."${c}" IS NOT NULL AND l."${c}" IS NULL)`).join(' OR ')}`,
    )
    if (stranded[0].c === 0) ok('every non-NULL parent value backfilled')
    else fail(`${stranded[0].c} non-NULL parent value(s) left un-backfilled`)

    console.log('')
  }

  // ── extended tables ──────────────────────────────────────────────────────
  for (const { parent, columns } of data?.extendLocales ?? []) {
    const locales = `${parent}_locales`
    console.log(`  ${locales} (extended)`)
    for (const column of columns) {
      if (await columnExists(client, locales, column)) ok(`column ${column}`)
      else fail(`column ${column} missing`)
    }
    console.log('')
  }

  // ── relaxed NOT NULL columns ─────────────────────────────────────────────
  const relaxNotNull = data?.relaxNotNull ?? []
  if (relaxNotNull.length) console.log('  relaxed NOT NULL columns')
  for (const [table, column] of relaxNotNull) {
    const nullable = await isNullable(client, table, column)
    if (nullable === true) ok(`${table}.${column} nullable`)
    else if (nullable === false) fail(`${table}.${column} is still NOT NULL`)
    else fail(`${table}.${column} missing`)
  }
  console.log('')

  if (failures) {
    console.error(`  ${failures} check(s) FAILED.`)
    process.exitCode = 1
  } else {
    console.log('  all postconditions hold.')
  }
}

async function main() {
  const { name, target } = resolveTarget()

  const client = new Client({
    connectionString: process.env.DATABASE_URL || process.env.DATABASE_URI,
  })
  await client.connect()

  try {
    if (preflight) {
      await reportPreflight(client, name, target)
      return
    }

    if (verify) {
      await reportVerify(client, name, target)
      return
    }

    const statements = rollback ? target.down() : target.up()

    if (dryRun) {
      console.log(`--- DRY RUN: ${name} — ${statements.length} statements (${rollback ? 'down' : 'up'}) ---\n`)
      statements.forEach((s, i) => console.log(`[${i + 1}]${s}`))
      return
    }

    const label = new Date().toISOString().replace(/[:.]/g, '-')
    console.log(`--- backup (${label}) ---`)
    const dir = await snapshot(client, target, label)

    const before = await counts(client, target)
    console.log('\n--- before ---')
    console.log('   ', JSON.stringify(before))

    console.log(`\n--- applying ${statements.length} statements (${name}, ${rollback ? 'down' : 'up'}) ---`)
    await client.query('BEGIN')
    try {
      for (let i = 0; i < statements.length; i++) {
        await client.query(statements[i])
      }
      await client.query('COMMIT')
      console.log('  committed')
    } catch (err) {
      await client.query('ROLLBACK')
      console.error('  ROLLED BACK —', (err as Error).message)
      console.error(`  nothing was changed; backup is at ${dir}`)
      process.exitCode = 1
      return
    }

    const after = await counts(client, target)
    console.log('\n--- after ---')
    console.log('   ', JSON.stringify(after))

    const drifted = target.countChecks.filter((t) => before[t] !== undefined && before[t] !== after[t])
    if (drifted.length) {
      console.error(`\n  ROW COUNT CHANGED in: ${drifted.join(', ')} — investigate before continuing`)
      process.exitCode = 1
    } else {
      console.log('\n  row counts unchanged')
    }
  } finally {
    await client.end().catch(() => {})
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
