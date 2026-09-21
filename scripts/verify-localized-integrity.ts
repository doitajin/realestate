import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'
import pg from 'pg'
import { parseLocalizedJson } from '../src/i18n/localized'

/**
 * Localized-data integrity gate.
 *
 * Finds values that were written to a `localized` field as an **object**.
 * Payload's local API does not split `{ en, ar }` into locale rows — it
 * JSON-stringifies the object into whichever locale row is being written, so
 *
 * ```ts
 * await payload.create({ collection: 'locations', data: { name: { en: 'Al Mouj' } } })
 * // locations_locales.name === '{"en":"Al Mouj"}'   ← one row, not a locale split
 * ```
 *
 * and the admin then renders that raw JSON as the record's title. For a rich-text
 * field the same mistake nests the locale map *around* the Lexical state
 * (`{"en":{"root":…}}`), which breaks the renderer instead of just looking wrong.
 *
 * ── Scope is derived, not listed ───────────────────────────────────────────
 * Every column of every non-`payload_*` table is scanned, so a new localized
 * field is covered the day it is added. An earlier hand-written scan looked only
 * at `varchar`/`text` and skipped the `jsonb` rich-text columns, where four of
 * the sixteen real defects in this database were hiding — and a second version
 * excluded any value containing `"root"` as a lexical-state false positive, which
 * discarded exactly the nested `{"en":{"root":…}}` corruption it was hunting.
 * Both blind spots printed a clean PASS.
 *
 * Exit code 1 when anything is found, so it can be wired into CI.
 *
 * Usage:
 *   npx tsx scripts/verify-localized-integrity.ts             # report only
 *   npx tsx scripts/verify-localized-integrity.ts --fix       # repair in place
 *   npx tsx scripts/verify-localized-integrity.ts --fix --dry-run
 */

const DEFAULT_LOCALE = 'en'
const APPLY = process.argv.includes('--fix') && !process.argv.includes('--dry-run')
const DRY_RUN = process.argv.includes('--dry-run')

/** Locale codes this project writes. Mirrors `src/i18n/routing.ts`. */
const LOCALES = ['en', 'ar']

const TEXT_TYPES = new Set(['character varying', 'text'])
const JSON_TYPES = new Set(['json', 'jsonb'])

type Hit = {
  table: string
  column: string
  dataType: string
  /** `_locale` on a `*_locales` table, `null` on a main table. */
  locale: string | null
  parentId: string | null
  /** Locator columns for the UPDATE — `_parent_id`/`_locale` or `id`. */
  where: Array<{ column: string; value: string | null }>
  raw: string
  /** The value the column should hold instead. */
  repaired: string
  shape: 'text' | 'json'
}

type Column = { column_name: string; data_type: string }

/**
 * Is this a `json`/`jsonb` value that is a locale map rather than real content?
 *
 * A legitimate Lexical state has a top-level `root` key; a locale map does not.
 * A rich-text value corrupted by the object-write bug is `{"en":{"root":…}}` —
 * an outer locale map wrapping a valid state — so only the *outer* keys decide.
 */
function isLocaleMapObject(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const rec = value as Record<string, unknown>
  if ('root' in rec) return false
  const keys = Object.keys(rec)
  return keys.length > 0 && keys.every((k) => LOCALES.includes(k))
}

/** Pick the locale to keep, preferring the default one. */
function preferredKey(map: Record<string, unknown>): string {
  if (DEFAULT_LOCALE in map) return DEFAULT_LOCALE
  return Object.keys(map)[0]
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL })

async function findHits(): Promise<Hit[]> {
  const hits: Hit[] = []

  const tables = await client.query<{ table_name: string }>(
    `select table_name from information_schema.tables
      where table_schema = 'public' and table_name not like 'payload_%'
      order by table_name`,
  )

  for (const { table_name } of tables.rows) {
    // Fetch EVERY column, not just the scannable ones: `_parent_id` is an integer
    // and `_locale` an enum, so a locator check derived from the text/json column
    // list found neither and skipped the whole table — a silent PASS.
    const allCols = await client.query<Column>(
      `select column_name, data_type from information_schema.columns
        where table_schema = 'public' and table_name = $1`,
      [table_name],
    )
    const scannable = allCols.rows.filter(
      (c) => TEXT_TYPES.has(c.data_type) || JSON_TYPES.has(c.data_type),
    )
    if (!scannable.length) continue

    const names = new Set(allCols.rows.map((c) => c.column_name))
    // `_parent_id` without `_locale` is a plain array table, not a locales table —
    // take whichever locator columns actually exist.
    const locator = names.has('_parent_id')
      ? ['_parent_id', '_locale'].filter((c) => names.has(c))
      : names.has('id')
        ? ['id']
        : []
    if (!locator.length) continue

    const selectors = ['*', ...locator].join(', ')

    for (const { column_name, data_type } of scannable) {
      const isJson = JSON_TYPES.has(data_type)
      // Cheap SQL prefilter only; the authoritative shape test runs in JS so the
      // text branch and the runtime resolver can never disagree.
      const prefilter = isJson
        ? `jsonb_typeof("${column_name}"::jsonb) = 'object'`
        : `btrim("${column_name}"::text) like '{%' and "${column_name}"::text like '%":%'`

      // A failing scan must be loud: an empty result and a broken query look
      // identical from the outside, and a gate that cannot fail is not a gate.
      const rows = await client.query(`select ${selectors} from "${table_name}" where ${prefilter}`)

      for (const row of rows.rows) {
        const value = row[column_name]
        let repaired: string | undefined
        let shape: 'text' | 'json' = isJson ? 'json' : 'text'

        if (typeof value === 'string') {
          const parsed = parseLocalizedJson(value)
          if (!parsed) continue
          repaired = parsed[preferredKey(parsed)] ?? ''
          shape = 'text'
        } else if (isLocaleMapObject(value)) {
          // The inner value is the real content (a Lexical state, or a string).
          const inner = value[preferredKey(value)]
          repaired = typeof inner === 'string' ? inner : JSON.stringify(inner)
          shape = 'json'
        } else {
          continue
        }

        hits.push({
          table: table_name,
          column: column_name,
          dataType: data_type,
          locale: row._locale ?? null,
          parentId: row._parent_id != null ? String(row._parent_id) : null,
          where: locator.map((column) => ({ column, value: row[column] ?? null })),
          raw: typeof value === 'string' ? value : JSON.stringify(value),
          repaired,
          shape,
        })
      }
    }
  }

  return hits
}

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error('DATABASE_URL is not set — cannot scan for localized-data corruption.')
    process.exit(2)
  }

  await client.connect()
  const hits = await findHits()

  if (!hits.length) {
    console.log('✓ verify-localized-integrity: no JSON-stringified localized values found.')
    await client.end()
    return
  }

  console.log(`\n✗ verify-localized-integrity: ${hits.length} corrupted localized value(s).\n`)
  for (const h of hits) {
    const at = h.locale
      ? `${h.table}.${h.column} (${h.locale} row of #${h.parentId})`
      : `${h.table}.${h.column} (row #${h.parentId})`
    console.log(`  ${at}`)
    console.log(`      found: ${h.raw.slice(0, 100)}`)
    console.log(`      want:  ${h.repaired.slice(0, 100)}`)
  }

  const byTable: Record<string, number> = {}
  for (const h of hits) byTable[h.table] = (byTable[h.table] ?? 0) + 1
  console.log('\n  by table:', byTable)

  if (!APPLY) {
    console.log('\nRe-run with --fix to repair in place (a backup is written first).\n')
    await client.end()
    process.exit(1)
  }

  // Back up every affected row before touching anything.
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const backupDir = path.join(process.cwd(), '.workbuddy-ai', 'backups', `localized-integrity-${stamp}`)
  fs.mkdirSync(backupDir, { recursive: true })
  const backup: Record<string, unknown[]> = {}
  for (const table of new Set(hits.map((h) => h.table))) {
    const rows = await client.query(`select * from "${table}"`)
    backup[table] = rows.rows
  }
  fs.writeFileSync(path.join(backupDir, 'rows.json'), JSON.stringify(backup, null, 2))

  console.log(`\n${DRY_RUN ? '[dry-run] ' : ''}repairing ${hits.length} value(s) — backup at ${backupDir}`)

  let repaired = 0
  for (const h of hits) {
    if (DRY_RUN) continue
    const params = h.where.map((w) => w.value)
    // Compare on `::text` so an enum column (`_locale`) and an integer key
    // (`_parent_id`) both accept a text parameter without a cast dance.
    const predicate = h.where.map((w, i) => `"${w.column}"::text = $${i + 2}`).join(' and ')
    const assignment = h.shape === 'json' ? `"${h.column}" = $1::jsonb` : `"${h.column}" = $1`
    try {
      await client.query(`update "${h.table}" set ${assignment} where ${predicate}`, [h.repaired, ...params])
      repaired++
    } catch (err) {
      console.error(`  ! ${h.table}.${h.column} #${h.parentId}: ${err instanceof Error ? err.message : err}`)
    }
  }

  if (!DRY_RUN) {
    const remaining = await findHits()
    console.log(`\n✓ repaired ${repaired}/${hits.length}; re-scan found ${remaining.length} remaining.`)
    await client.end()
    process.exit(remaining.length ? 1 : 0)
  }

  await client.end()
  process.exit(1)
}

main().catch((err) => {
  console.error(err)
  process.exit(2)
})
