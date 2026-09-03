/**
 * Full collection audit for the Payload CMS project.
 *
 * For EVERY collection it checks:
 *   1. Registration  — file on disk, imported in payload.config.ts, slug declared,
 *                      slug present in the runtime payload.collections map
 *   2. Loading       — can Payload actually query it? (find limit 0)
 *   3. Fields vs DB  — walks the field tree (groups / arrays / tabs / rows),
 *                      computes the table+column Payload expects for each leaf
 *                      field (including `localized: true` → `<table>_locales`),
 *                      and diffs against information_schema
 *
 * Read-only. Never writes, pushes or migrates.
 */
import 'dotenv/config'
import fs from 'fs'
import path from 'path'
import { getTableColumns, getTableName, is } from 'drizzle-orm'
import { PgTable } from 'drizzle-orm/pg-core'
import { getPayload } from 'payload'
import configPromise from '../src/payload.config.js'

// Payload's own implementation (payload/dist/versions/migrations/localizeStatus/shared.js)
const toSnakeCase = (str: string): string =>
  str.replace(/([A-Z])/g, '_$1').toLowerCase().replace(/^_/, '').replace(/-/g, '_')

type Attr = { fieldPath: string; localized: boolean; type: string }

const LEAF_SKIP = new Set(['ui', 'collapsible', 'tabs', 'row', 'group', 'array', 'blocks'])
const NO_COLUMN = new Set(['relationship', 'upload', 'hasMany'])

/** Walk a Payload field tree, attributing each leaf to (table, column). */
function walk(
  fields: any[] | undefined,
  ctx: { table: string; prefix: string[]; localized: boolean },
  collection: string,
  out: Map<string, Attr>,
) {
  for (const f of fields ?? []) {
    if (!f || typeof f !== 'object') continue
    const type: string = f.type

    // Presentational / structural wrappers keep the same table + prefix
    if (type === 'tabs') {
      for (const tab of f.tabs ?? []) walk(tab.fields, ctx, collection, out)
      continue
    }
    if (type === 'row' || type === 'collapsible' || type === 'ui') {
      walk(f.fields, ctx, collection, out)
      continue
    }

    const localized = ctx.localized || Boolean(f.localized)
    const prefix = f.name ? [...ctx.prefix, f.name] : ctx.prefix

    if (type === 'group') {
      walk(f.fields, { ...ctx, prefix, localized }, collection, out)
      continue
    }

    if (type === 'array') {
      // Arrays get their own table: <parent_table>_<snake(full path)>
      const childTable = `${ctx.table}_${toSnakeCase(prefix.join('_'))}`
      walk(f.fields, { table: childTable, prefix: [], localized }, collection, out)
      continue
    }

    if (type === 'blocks') {
      // Blocks: with blocksAsJSON they are stored inline; otherwise each block
      // gets `<parent>_<path>_<blockSlug>`. Skipped for attribution — the
      // authoritative Drizzle diff below still covers these tables.
      continue
    }

    if (!f.name) continue

    const table = localized ? `${ctx.table}_locales` : ctx.table
    const column = toSnakeCase(prefix.join('_'))
    out.set(`${table}::${column}`, {
      fieldPath: prefix.join('.'),
      localized,
      type,
    })
  }
}

async function main() {
  const OUT: string[] = []
  const say = (s = '') => OUT.push(s)

  // ── 1. Files on disk vs payload.config imports ─────────────
  const collectionsDir = path.resolve('src/collections')
  const files = fs.readdirSync(collectionsDir).filter((f) => f.endsWith('.ts')).sort()
  const cfgSrc = fs.readFileSync(path.resolve('src/payload.config.ts'), 'utf8')

  const payload = await getPayload({ config: configPromise })
  const db: any = payload.db

  // ── Live DB ────────────────────────────────────────────────
  const liveRes = await db.pool.query(
    `SELECT table_name, column_name FROM information_schema.columns
      WHERE table_schema = 'public'`,
  )
  const live = new Map<string, Set<string>>()
  for (const r of liveRes.rows as Array<{ table_name: string; column_name: string }>) {
    if (!live.has(r.table_name)) live.set(r.table_name, new Set())
    live.get(r.table_name)!.add(r.column_name)
  }

  // ── Expected (Drizzle = what Payload actually built) ───────
  const tables: Record<string, unknown> = db.tables ?? {}
  const expected = new Map<string, Set<string>>()
  for (const value of Object.values(tables)) {
    if (!is(value, PgTable)) continue
    const name = getTableName(value as PgTable)
    const cols = getTableColumns(value as PgTable)
    expected.set(name, new Set(Object.values(cols).map((c: any) => c.name)))
  }

  // ── 2 & 3. Per-collection field walk ───────────────────────
  const registered = Object.keys(payload.collections).sort()

  say('='.repeat(78))
  say(' PAYLOAD COLLECTION AUDIT')
  say('='.repeat(78))
  say(`Collection files on disk : ${files.length}`)
  say(`Collections registered   : ${registered.length}`)
  say(`Drizzle tables expected  : ${expected.size}`)
  say(`Live tables in DB        : ${live.size}`)
  say()

  // ---- Registration table ----
  say('-'.repeat(78))
  say(' 1. REGISTRATION (file → import → slug → runtime)')
  say('-'.repeat(78))
  const regIssues: string[] = []
  const fileToSlug = new Map<string, string>()
  for (const file of files) {
    const base = file.replace(/\.ts$/, '')
    const src = fs.readFileSync(path.join(collectionsDir, file), 'utf8')
    const slugMatch = src.match(/slug:\s*['"]([^'"]+)['"]/)
    const slug = slugMatch?.[1]
    const imported = new RegExp(
      `import\\s*\\{[^}]*\\b${base}\\b[^}]*\\}\\s*from\\s*['"][^'"]*collections/${base}['"]`,
    ).test(cfgSrc)
    const inCollectionsArray = slug
      ? new RegExp(`^\\s*${base},?\\s*$`, 'm').test(cfgSrc)
      : false
    const runtime = slug ? registered.includes(slug) : false

    if (slug) fileToSlug.set(base, slug)

    const flags = [
      imported ? 'import:ok' : 'import:MISSING',
      inCollectionsArray ? 'array:ok' : 'array:MISSING',
      slug ? `slug:${slug}` : 'slug:NOT-DECLARED',
      runtime ? 'runtime:ok' : 'runtime:MISSING',
    ]
    const bad = flags.some((f) => f.endsWith('MISSING') || f.startsWith('slug:NOT'))
    say(`  ${bad ? '✗' : '✓'} ${base.padEnd(26)} ${flags.join('  ')}`)
    if (bad) regIssues.push(base)
  }
  say()
  say(`  Registration issues: ${regIssues.length ? regIssues.join(', ') : 'none'}`)
  say()

  // Slugs registered but with no file
  const reverseSlugs = new Set(fileToSlug.values())
  const orphanSlugs = registered.filter((s) => !reverseSlugs.has(s) && !s.startsWith('payload-'))
  if (orphanSlugs.length) {
    say(`  Registered with no matching file: ${orphanSlugs.join(', ')}`)
  }

  // ---- Per collection: load + schema ----
  say()
  say('-'.repeat(78))
  say(' 2. LOADING + FIELD/DB PARITY (per collection)')
  say('-'.repeat(78))

  const summary: Array<{ slug: string; load: string; miss: number; extra: number; loc: number }> = []

  for (const slug of registered) {
    const cfg: any = (payload.collections as any)[slug]?.config
    const snakeSlug = toSnakeCase(slug)

    // --- load test ---
    let load = 'OK'
    try {
      await payload.find({ collection: slug as any, limit: 0, depth: 0 })
    } catch (e: any) {
      load = (e?.message ?? String(e)).split('\n')[0].slice(0, 100)
    }

    // --- field walk → attribution index ---
    const attr = new Map<string, Attr>()
    const baseTable = snakeSlug
    walk(cfg?.fields ?? [], { table: baseTable, prefix: [], localized: false }, slug, attr)

    // --- tables belonging to this collection (longest-prefix match) ---
    const allTables = [...expected.keys(), ...live.keys()]
    const mine = new Set<string>()
    for (const t of allTables) {
      if (t === baseTable || t.startsWith(baseTable + '_')) mine.add(t)
    }

    const missingTables: string[] = []
    const missingCols: Array<[string, string, Attr | undefined]> = []
    const extraCols: Array<[string, string]> = []
    let localizedProblems = 0

    for (const t of [...mine].sort()) {
      const exp = expected.get(t)
      const liv = live.get(t)

      if (exp && !liv) {
        missingTables.push(t)
        if (t.endsWith('_locales')) localizedProblems++
        continue
      }
      if (!exp || !liv) continue

      for (const c of [...exp].sort()) {
        if (!liv.has(c)) {
          const a = attr.get(`${t}::${c}`)
          missingCols.push([t, c, a])
          if (t.endsWith('_locales')) localizedProblems++
        }
      }
      for (const c of [...liv].sort()) {
        if (!exp.has(c)) extraCols.push([t, c])
      }
    }

    summary.push({
      slug,
      load,
      miss: missingCols.length + missingTables.length,
      extra: extraCols.length,
      loc: localizedProblems,
    })

    const broken = load !== 'OK'
    if (broken || missingTables.length || missingCols.length || extraCols.length) {
      say()
      say(`  ── ${slug}  (${snakeSlug}) ─────────────────────────────`)
      say(`     load: ${broken ? '✗ ' + load : '✓ OK'}`)
      if (missingTables.length) {
        say(`     MISSING TABLES (${missingTables.length}):`)
        for (const t of missingTables) say(`        ✗ ${t}`)
      }
      if (missingCols.length) {
        say(`     MISSING COLUMNS (${missingCols.length}):`)
        for (const [t, c, a] of missingCols) {
          const who = a ? `${a.fieldPath}${a.localized ? ' [localized]' : ''}` : '(unattributed)'
          say(`        ✗ ${t}.${c}   ← field: ${who}`)
        }
      }
      if (extraCols.length) {
        say(`     ORPHANED COLUMNS in DB (${extraCols.length}):`)
        for (const [t, c] of extraCols) say(`        + ${t}.${c}`)
      }
    }
  }

  // ---- Summary table ----
  say()
  say('-'.repeat(78))
  say(' 3. SUMMARY')
  say('-'.repeat(78))
  say(`  ${'collection'.padEnd(24)} ${'load'.padEnd(6)} ${'missing'.padEnd(8)} ${'orphan'.padEnd(7)} locale`)
  for (const s of summary) {
    say(
      `  ${s.slug.padEnd(24)} ${(s.load === 'OK' ? 'ok' : 'FAIL').padEnd(6)} ` +
        `${String(s.miss).padEnd(8)} ${String(s.extra).padEnd(7)} ${s.loc}`,
    )
  }
  const broken = summary.filter((s) => s.load !== 'OK')
  say()
  say(`  Collections failing to load: ${broken.length}/${summary.length}`)
  if (broken.length) say(`    → ${broken.map((b) => b.slug).join(', ')}`)

  fs.writeFileSync('scratch/collection-audit.txt', OUT.join('\n'), 'utf8')
  console.log(OUT.join('\n'))

  await db.pool?.end?.()
  process.exit(0)
}

main().catch((e) => {
  console.error('FATAL', e)
  process.exit(1)
})
