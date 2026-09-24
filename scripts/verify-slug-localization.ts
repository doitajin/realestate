/**
 * Postcondition gate for `20260924_160000_localize_url_slugs`.
 *
 * Moving a slug into `_locales` is a data move disguised as a schema change: the
 * schema can be perfect while every public URL 404s, because Payload does not
 * apply `fallbackLocale` to **queries** — a `where: { slug: { equals } }` in
 * locale `ar` matches `ar` rows only. So "the migration committed" proves
 * nothing about the thing that actually matters. This checks the thing that
 * matters.
 *
 * Usage
 *   npx tsx scripts/verify-slug-localization.ts                       # newest backup
 *   npx tsx scripts/verify-slug-localization.ts <backup-dir>          # a specific one
 *
 * The backup is the `slug` snapshot the migration writes before it changes
 * anything (`.workbuddy-ai/backups/<timestamp>/`), which is what makes the
 * "no English URL changed" claim checkable rather than asserted.
 *
 * Deliberately asserts only **durable** invariants, so it stays valid after the
 * Arabic slugs are applied by `scripts/seed-arabic.ts`. It does *not* assert
 * that `ar` equals the old English slug — that was true only in the window
 * between the migration and the Arabic backfill, and pinning it would turn a
 * green gate red for the wrong reason.
 */
import 'dotenv/config'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { Client } from 'pg'

const COLLECTIONS = ['properties', 'projects', 'developers', 'locations']
const BACKUP_ROOT = join('.workbuddy-ai', 'backups')

/** Newest directory under `.workbuddy-ai/backups` that holds a `properties.json`. */
function newestBackup(): string {
  const dirs = readdirSync(BACKUP_ROOT)
    .map((d) => join(BACKUP_ROOT, d))
    .filter((d) => statSync(d).isDirectory())
    .filter((d) => {
      try {
        return readFileSync(join(d, 'properties.json')) !== undefined
      } catch {
        return false
      }
    })
    .sort()
  const latest = dirs[dirs.length - 1]
  if (!latest) throw new Error(`no usable backup found under ${BACKUP_ROOT}`)
  return latest
}

const backup = process.argv[2] ?? newestBackup()
console.log(`--- verify: slug localization ---\n  reference backup: ${backup}\n`)

const client = new Client({
  connectionString: process.env.DATABASE_URL || process.env.DATABASE_URI,
})
await client.connect()

let failures = 0
const ok = (m: string) => console.log(`  ok    ${m}`)
const fail = (m: string) => {
  console.log(`  FAIL  ${m}`)
  failures++
}

/** Pre-migration `slug` per parent id, from the JSON snapshot. */
function before(coll: string): Map<number, string> {
  const rows = JSON.parse(readFileSync(join(backup, `${coll}.json`), 'utf8')) as Array<{
    id: number
    slug: string | null
  }>
  return new Map(rows.map((r) => [r.id, r.slug ?? '']))
}

for (const coll of COLLECTIONS) {
  const loc = `${coll}_locales`
  console.log(`  ${coll}`)

  const { rows } = await client.query(
    `SELECT "_parent_id" AS id, "_locale" AS locale, "slug" AS slug
       FROM "${loc}" ORDER BY "_parent_id", "_locale"`,
  )

  // 1. No locale row may be left without a slug. A NULL `ar` slug is not a
  //    harmless gap — it is a 404 on the Arabic page, because query fallback
  //    does not exist.
  const blank = rows.filter((r) => !r.slug)
  if (blank.length === 0) ok(`${rows.length} locale rows all carry a slug`)
  else fail(`${blank.length} locale row(s) blank: ${blank.map((b) => `${b.id}/${b.locale}`).join(', ')}`)

  // 2. Every `en` row still has the exact string that was in the parent column.
  //    This is the "no English URL changed" guarantee.
  const pre = before(coll)
  const drift = rows.filter((r) => r.locale === 'en' && pre.get(r.id) !== r.slug)
  if (drift.length === 0) ok('every `en` slug is byte-identical to the pre-migration value')
  else for (const d of drift) fail(`en id=${d.id}: "${pre.get(d.id)}" -> "${d.slug}"`)

  // 3. Both locales must be present for every parent, or one language has no URL.
  const parents = new Set(rows.map((r) => r.id))
  const missingLocale = [...parents].filter(
    (id) => !rows.some((r) => r.id === id && r.locale === 'ar'),
  )
  if (missingLocale.length === 0) ok('every parent has both en and ar slug rows')
  else fail(`no ar slug row for parent id(s): ${missingLocale.join(', ')}`)

  // 4. The unique index moved to the locales table and is scoped per locale.
  const { rows: idx } = await client.query(
    `SELECT indexdef FROM pg_indexes WHERE schemaname='public' AND tablename=$1`,
    [loc],
  )
  if (idx.some((r) => /UNIQUE/i.test(r.indexdef) && /\(slug, _locale\)/.test(r.indexdef)))
    ok('unique index is UNIQUE (slug, _locale) on the locales table')
  else fail(`no UNIQUE (slug, _locale) index on ${loc}`)

  const { rows: stale } = await client.query(
    `SELECT indexdef FROM pg_indexes WHERE schemaname='public' AND tablename=$1 AND indexdef LIKE '%slug%'`,
    [coll],
  )
  if (stale.length === 0) ok(`parent table ${coll} keeps no slug index`)
  else fail(`${coll} still indexes slug: ${stale.map((s) => s.indexdef).join(' | ')}`)
}

// 5. Break-test the index, because a unique index that does not reject anything
//    passes every check above. Two directions, both required.
console.log('  uniqueness (break-test)')
{
  const { rows } = await client.query(
    `SELECT "_parent_id" AS id, "slug" FROM "properties_locales" WHERE "_locale"='en' ORDER BY "slug" LIMIT 2`,
  )
  if (rows.length < 2) {
    fail('not enough rows to break-test')
  } else {
    const [a, b] = rows

    try {
      await client.query('BEGIN')
      await client.query(
        `UPDATE "properties_locales" SET "slug"=$1 WHERE "_parent_id"=$2 AND "_locale"='en'`,
        [a.slug, b.id],
      )
      await client.query('ROLLBACK')
      fail('a duplicate slug within one locale was ACCEPTED')
    } catch {
      await client.query('ROLLBACK')
      ok('a duplicate slug within one locale is rejected')
    }

    // A synthetic value, present in neither locale: reusing a real slug would
    // collide with its own sibling row and prove nothing about scoping.
    const probe = 'zz-scoping-probe-do-not-keep'
    try {
      await client.query('BEGIN')
      await client.query(
        `UPDATE "properties_locales" SET "slug"=$1 WHERE "_parent_id"=$2 AND "_locale"='en'`,
        [probe, a.id],
      )
      await client.query(
        `UPDATE "properties_locales" SET "slug"=$1 WHERE "_parent_id"=$2 AND "_locale"='ar'`,
        [probe, b.id],
      )
      await client.query('ROLLBACK')
      ok('the same slug in the other locale is accepted (scoping is per-locale)')
    } catch (e) {
      await client.query('ROLLBACK')
      fail(`cross-locale reuse rejected — scoping is wrong: ${(e as Error).message.split('\n')[0]}`)
    }
  }
}

await client.end()

if (failures) {
  console.error(`\n  ${failures} check(s) FAILED.`)
  process.exitCode = 1
} else {
  console.log('\n  all postconditions hold.')
}
