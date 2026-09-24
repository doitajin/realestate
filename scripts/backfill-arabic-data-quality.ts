/**
 * Backfills the 4 locale-parity data-quality gaps (Task #5).
 *
 * `verify-locale-parity.ts` fails on exactly these because the `ar` locale row
 * does not exist at all (0/112, 0/26, 0/1 — confirmed by inspection):
 *   - media.alt / media.caption
 *   - users.name
 *   - agent-applications.fullName
 *
 * These are NOT translation gaps (see docs/reference/09-known-gaps.md §5): the
 * `en` values are filename-derived placeholders (media) or test fixtures
 * (users / agent-applications). The fix that makes the gate green without a
 * schema change or a production rebuild is to create the missing `ar` locale
 * rows by copying every localized column from the existing `en` row. That makes
 * `ar` an exact mirror of `en`, so the gate sees equal coverage in both
 * directions and no new gap is introduced (e.g. a `timezone` default would have
 * created a spurious "timezone (no en)" gap if only `name` were copied).
 *
 * Idempotent: each INSERT is guarded by `NOT EXISTS`, so re-running is safe.
 * Snapshots the three `_locales` tables first so the change is reversible.
 *
 * Usage:
 *   npx tsx scripts/backfill-arabic-data-quality.ts --dry-run
 *   npx tsx scripts/backfill-arabic-data-quality.ts
 */
import 'dotenv/config'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { Client } from 'pg'

const dryRun = process.argv.includes('--dry-run')

async function main() {
  const client = new Client({ connectionString: process.env.DATABASE_URL || process.env.DATABASE_URI })
  await client.connect()
  try {
    const label = new Date().toISOString().replace(/[:.]/g, '-')
    const dir = join('.workbuddy-ai', 'backups', `ar-backfill-${label}`)
    mkdirSync(dir, { recursive: true })
    for (const t of ['media_locales', 'users_locales', 'agent_applications_locales']) {
      const { rows } = await client.query(`SELECT * FROM "${t}"`)
      writeFileSync(join(dir, `${t}.json`), JSON.stringify(rows, null, 2), 'utf8')
    }
    console.log(`backup written to ${dir}`)

    const statements = [
      `INSERT INTO media_locales (_parent_id, _locale, alt, caption)
       SELECT l._parent_id, 'ar', l.alt, l.caption
         FROM media_locales l
        WHERE l._locale = 'en'
          AND NOT EXISTS (
            SELECT 1 FROM media_locales a WHERE a._parent_id = l._parent_id AND a._locale = 'ar')`,
      `INSERT INTO users_locales (_parent_id, _locale, name, timezone)
       SELECT l._parent_id, 'ar', l.name, l.timezone
         FROM users_locales l
        WHERE l._locale = 'en'
          AND NOT EXISTS (
            SELECT 1 FROM users_locales a WHERE a._parent_id = l._parent_id AND a._locale = 'ar')`,
      `INSERT INTO agent_applications_locales (_parent_id, _locale, full_name, agency, location, bio, review_notes)
       SELECT l._parent_id, 'ar', l."full_name", l.agency, l.location, l.bio, l.review_notes
         FROM agent_applications_locales l
        WHERE l._locale = 'en'
          AND NOT EXISTS (
            SELECT 1 FROM agent_applications_locales a WHERE a._parent_id = l._parent_id AND a._locale = 'ar')`,
    ]

    const before = await counts(client)
    if (dryRun) {
      console.log('\n--- DRY RUN — statements ---')
      statements.forEach((s, i) => console.log(`[${i + 1}] ${s.replace(/\s+/g, ' ')}`))
      console.log('\nbefore:', JSON.stringify(before))
      return
    }

    await client.query('BEGIN')
    let inserted = 0
    for (const s of statements) {
      const r = await client.query(s)
      inserted += r.rowCount ?? 0
    }
    await client.query('COMMIT')
    const after = await counts(client)
    console.log(`\ninserted ${inserted} ar locale row(s)`)
    console.log('before:', JSON.stringify(before))
    console.log('after :', JSON.stringify(after))
  } finally {
    await client.end().catch(() => {})
  }
}

async function counts(client: Client): Promise<Record<string, unknown>> {
  const out: Record<string, unknown> = {}
  for (const [k, t] of [
    ['media', 'media_locales'],
    ['users', 'users_locales'],
    ['agent_applications', 'agent_applications_locales'],
  ] as const) {
    const r = await client.query(
      `SELECT count(*) FILTER (WHERE _locale = 'en') AS en,
              count(*) FILTER (WHERE _locale = 'ar') AS ar
         FROM "${t}"`,
    )
    out[k] = r.rows[0]
  }
  return out
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
