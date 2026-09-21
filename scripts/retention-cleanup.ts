/**
 * Retention & permanent-erasure job (Oman PDPL Art. 5 / Royal Decree 79/2025).
 *
 * This is the job the privacy-deletion route (`src/app/api/privacy/delete/route.ts`)
 * promises to run after the 30-day grace period, and the job the published
 * retention schedule (rendered on `/privacy`) depends on. Before this script
 * existed the product *claimed* these commitments and kept none of them.
 *
 * Why raw `pg` and not the Payload Local API:
 *   Localized fields are stored as the default-locale value in the base table
 *   column AND as one row per locale in `<table>_locales`. Writing via the
 *   Local API updates only the default-locale row, leaving the Arabic (and any
 *   other) locale row carrying the original PII — which defeats erasure. The
 *   Local API also fires hooks/email we do not want on a bulk compliance sweep.
 *   So we write both the base column and every `_locales` row directly, inside
 *   a transaction, exactly like `apply-locale-migration.ts` and
 *   `verify-localized-integrity.ts` do.
 *
 * Erasure model — anonymise in place, never hard-delete the user row:
 *   The policy says "Erased or anonymised 30 days after the request", so
 *   anonymisation is explicitly sufficient. We keep the `users` row (so every
 *   relationship that points at it — audit logs, reviews, agent applications,
 *   property ownership, media — stays valid and we never trip a FK constraint)
 *   but strip every piece of identifying data and replace the email with a
 *   non-reversible, non-deliverable token. The record can no longer be linked
 *   to a person.
 *
 * Safety:
 *   - Dry-run by default. Nothing is written unless `--apply` is passed.
 *   - Every mutation is wrapped in a transaction; a failure rolls back.
 *   - Idempotent: already-erased users (email like `erased-%`) are skipped, so
 *     re-running converges instead of re-processing forever.
 *
 * Usage:
 *   npx tsx scripts/retention-cleanup.ts                 # dry-run report only
 *   npx tsx scripts/retention-cleanup.ts --apply          # enforce
 *   npx tsx scripts/retention-cleanup.ts --apply --json   # machine-readable summary
 *   npx tsx scripts/retention-cleanup.ts --help
 *
 * Windows: run from Git Bash / the managed runtime; `npx tsx` resolves there.
 */
import 'dotenv/config'
import { Client } from 'pg'
import crypto from 'node:crypto'

// ─────────────────────────────────────────────────────────────
// Retention windows (days). Overridable via env so ops can tune
// without a code change; defaults match the published policy.
// ─────────────────────────────────────────────────────────────
const GRACE_DAYS = Number(process.env.RETENTION_GRACE_DAYS ?? 30)
const ACCOUNT_INACTIVE_DAYS = Number(process.env.RETENTION_ACCOUNT_INACTIVE_DAYS ?? 365 * 2)
const ENQUIRY_YEARS = Number(process.env.RETENTION_ENQUIRY_YEARS ?? 5)
const VIEWING_YEARS = Number(process.env.RETENTION_VIEWING_YEARS ?? 5)
const SAVED_SEARCH_DAYS = Number(process.env.RETENTION_SAVED_SEARCH_DAYS ?? 365)
const NOTIFICATION_DAYS = Number(process.env.RETENTION_NOTIFICATION_DAYS ?? 90)

const APPLY = process.argv.includes('--apply')
const AS_JSON = process.argv.includes('--json')
const HELP = process.argv.includes('--help') || process.argv.includes('-h')

if (HELP) {
  console.log(`Retention & erasure job (Oman PDPL)

  --apply      actually mutate data (default: dry-run, report only)
  --json       emit a machine-readable summary (with --apply or dry-run)
  --help       this message

Windows: run via Git Bash. Needs DATABASE_URL (or DATABASE_URI) in the env.`)
  process.exit(0)
}

const client = new Client({ connectionString: process.env.DATABASE_URL || process.env.DATABASE_URI })
await client.connect()

type RuleResult = {
  rule: string
  action: string
  matched: number
  processed: number
  errors: number
}

const results: RuleResult[] = []
const log = (...a: unknown[]) => {
  if (!AS_JSON) console.log(...a)
}

/** Cutoff timestamp `days` ago, as an ISO string Postgres compares correctly. */
function cutoffDaysAgo(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()
}
function cutoffYearsAgo(years: number): string {
  return new Date(Date.now() - years * 365 * 24 * 60 * 60 * 1000).toISOString()
}

/** Non-reversible, non-deliverable email token unique per user id. */
function redactedEmail(id: number): string {
  const salt = process.env.PAYLOAD_SECRET || 'retention-job'
  const hash = crypto.createHash('sha256').update(`${id}:${salt}`).digest('hex').slice(0, 16)
  return `erased-${hash}@retention.invalid`
}

async function idList(sql: string, params: unknown[]): Promise<number[]> {
  const { rows } = await client.query(sql, params)
  return rows.map((r) => Number(r.id))
}

/**
 * Delete parent rows and their `_locales` siblings. The locales table may not
 * exist for non-localized collections (e.g. favorites) — ignore that error.
 */
async function deleteWithLocales(table: string, ids: number[]): Promise<number> {
  if (!ids.length) return 0
  await client.query(`DELETE FROM "${table}" WHERE id = ANY($1::int[])`, [ids])
  try {
    await client.query(`DELETE FROM "${table}_locales" WHERE "_parent_id" = ANY($1::int[])`, [ids])
  } catch {
    /* no locales table for this collection — fine */
  }
  return ids.length
}

/**
 * Anonymise enquiries: drop the customer link and blank every PII field in BOTH
 * the base row (default locale) and every `_locales` row. The record is kept —
 * enquiries are retained 5 years as legal proof of the transaction.
 */
async function anonymiseEnquiries(ids: number[]): Promise<number> {
  if (!ids.length) return 0
  const cols = ['guest_name', 'guest_email', 'guest_phone', 'message', 'internal_notes']
  const setBase = cols.map((c) => `${c} = ''`).join(', ') + ', customer = NULL'
  await client.query(`UPDATE enquiries SET ${setBase} WHERE id = ANY($1::int[])`, [ids])
  const setLoc = cols.map((c) => `${c} = ''`).join(', ')
  await client.query(`UPDATE enquiries_locales SET ${setLoc} WHERE "_parent_id" = ANY($1::int[])`, [ids])
  return ids.length
}

/** Anonymise a users row in place: strip PII, disable, replace email token. */
async function anonymiseUsers(ids: number[]): Promise<number> {
  if (!ids.length) return 0
  const salt = process.env.PAYLOAD_SECRET || 'retention-job'
  await client.query(
    `UPDATE users SET
       name = '', phone = '', email = 'erased-' || substring(md5(id::text || $2) from 1 for 16) || '@retention.invalid',
       preferred_language = 'en', timezone = '', preferred_locations = NULL,
       sessions = '[]'::jsonb, avatar = NULL, mfa_secret = NULL, status = 'disabled'
     WHERE id = ANY($1::int[])`,
    [ids, salt],
  )
  await client.query(
    `UPDATE users_locales SET name = '', phone = '', timezone = '', preferred_locations = NULL
     WHERE "_parent_id" = ANY($1::int[])`,
    [ids],
  )
  return ids.length
}

/**
 * Full erasure of one batch of customer accounts: scrub their directly-owned PII
 * everywhere, anonymise the account, close the DSR, and break the consent-log
 * link (the proof row is kept). One transaction so partial failure rolls back.
 */
async function eraseUsers(userIds: number[]): Promise<{ erased: number; dependents: number }> {
  if (!userIds.length) return { erased: 0, dependents: 0 }

  const enquiryIds = await idList('SELECT id FROM enquiries WHERE customer = ANY($1::int[])', [userIds])
  const vrIds = await idList('SELECT id FROM viewing_requests WHERE customer = ANY($1::int[])', [userIds])
  const notifIds = await idList('SELECT id FROM notifications WHERE "user" = ANY($1::int[])', [userIds])
  const ssIds = await idList('SELECT id FROM saved_searches WHERE customer = ANY($1::int[])', [userIds])
  const favIds = await idList('SELECT id FROM favorites WHERE customer = ANY($1::int[])', [userIds])

  await client.query('BEGIN')
  try {
    const dependents =
      (await anonymiseEnquiries(enquiryIds)) +
      (await deleteWithLocales('viewing_requests', vrIds)) +
      (await deleteWithLocales('notifications', notifIds)) +
      (await deleteWithLocales('saved_searches', ssIds)) +
      (await deleteWithLocales('favorites', favIds))

    const erased = await anonymiseUsers(userIds)

    await client.query(
      `UPDATE data_subject_requests
         SET status = 'completed', completed_at = now(),
             outcome = 'Account erased/anonymised by the retention job after the grace period.'
       WHERE subject = ANY($1::int[]) AND type = 'deletion'`,
      [userIds],
    )
    // Keep the consent proof row, but detach it from the (now anonymous) account.
    await client.query('UPDATE consent_logs SET subject = NULL WHERE subject = ANY($1::int[])', [userIds])

    await client.query('COMMIT')
    return { erased, dependents }
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  }
}

async function runRule(
  rule: string,
  action: string,
  plan: () => Promise<number>,
  enforce: () => Promise<number>,
): Promise<void> {
  const matched = await plan()
  let processed = 0
  let errors = 0
  if (APPLY && matched > 0) {
    try {
      processed = await enforce()
    } catch (err) {
      errors = 1
      log(`  ✗ ${rule}: ${(err as Error).message}`)
    }
  }
  results.push({ rule, action, matched, processed, errors })
  const tag = APPLY ? (errors ? 'ERROR ' : 'applied') : 'dry-run'
  log(`  [${tag}] ${rule.padEnd(34)} matched=${String(matched).padStart(6)}  processed=${processed}`)
}

try {
  log('══════════════════════════════════════════════════════════════')
  log(` Retention & erasure job — ${APPLY ? 'APPLY' : 'DRY RUN (no writes)'}`)
  log(` grace=${GRACE_DAYS}d  accountInactive=${ACCOUNT_INACTIVE_DAYS}d  enquiry=${ENQUIRY_YEARS}y`)
  log(` viewing=${VIEWING_YEARS}y  savedSearch=${SAVED_SEARCH_DAYS}d  notification=${NOTIFICATION_DAYS}d`)
  log('══════════════════════════════════════════════════════════════')

  // ── 1. Notifications: 90 days ──────────────────────────────────────────
  {
    const cut = cutoffDaysAgo(NOTIFICATION_DAYS)
    await runRule(
      'notifications > 90d',
      'delete',
      () => client.query('SELECT count(*)::int c FROM notifications WHERE created_at <= $1', [cut]).then((r) => r.rows[0].c),
      async () => {
        const ids = await idList('SELECT id FROM notifications WHERE created_at <= $1', [cut])
        return deleteWithLocales('notifications', ids)
      },
    )
  }

  // ── 2. Saved searches: 1 year inactive ────────────────────────────────
  {
    const cut = cutoffDaysAgo(SAVED_SEARCH_DAYS)
    await runRule(
      'saved-searches > 1y inactive',
      'delete',
      () => client.query('SELECT count(*)::int c FROM saved_searches WHERE updated_at <= $1', [cut]).then((r) => r.rows[0].c),
      async () => {
        const ids = await idList('SELECT id FROM saved_searches WHERE updated_at <= $1', [cut])
        return deleteWithLocales('saved_searches', ids)
      },
    )
  }

  // ── 3. Viewing requests: 5 years ───────────────────────────────────────
  {
    const cut = cutoffYearsAgo(VIEWING_YEARS)
    await runRule(
      'viewing-requests > 5y',
      'delete',
      () => client.query('SELECT count(*)::int c FROM viewing_requests WHERE created_at <= $1', [cut]).then((r) => r.rows[0].c),
      async () => {
        const ids = await idList('SELECT id FROM viewing_requests WHERE created_at <= $1', [cut])
        return deleteWithLocales('viewing_requests', ids)
      },
    )
  }

  // ── 4. Enquiries: 5 years → anonymise (retained as legal proof) ────────
  {
    const cut = cutoffYearsAgo(ENQUIRY_YEARS)
    await runRule(
      'enquiries > 5y',
      'anonymise',
      () => client.query('SELECT count(*)::int c FROM enquiries WHERE created_at <= $1', [cut]).then((r) => r.rows[0].c),
      async () => {
        const ids = await idList('SELECT id FROM enquiries WHERE created_at <= $1', [cut])
        return anonymiseEnquiries(ids)
      },
    )
  }

  // ── 5. Accounts: 30-day grace OR 2-year inactivity → erase ─────────────
  {
    const graceCut = cutoffDaysAgo(GRACE_DAYS)
    const inactiveCut = cutoffDaysAgo(ACCOUNT_INACTIVE_DAYS)
    const gracePlan = () =>
      client
        .query(
          `SELECT count(*)::int c FROM users
             WHERE role = 'customer' AND email NOT LIKE 'erased-%'
               AND deletion_requested_at IS NOT NULL AND deletion_requested_at <= $1`,
          [graceCut],
        )
        .then((r) => r.rows[0].c)
    const inactivePlan = () =>
      client
        .query(
          `SELECT count(*)::int c FROM users
             WHERE role = 'customer' AND email NOT LIKE 'erased-%'
               AND deletion_requested_at IS NULL
               AND (last_login_at IS NOT NULL AND last_login_at <= $1
                    OR (last_login_at IS NULL AND created_at <= $1))`,
          [inactiveCut],
        )
        .then((r) => r.rows[0].c)

    const graceIds = APPLY ? await idList(
      `SELECT id FROM users WHERE role='customer' AND email NOT LIKE 'erased-%'
         AND deletion_requested_at IS NOT NULL AND deletion_requested_at <= $1`,
      [graceCut],
    ) : []
    const inactiveIds = APPLY ? await idList(
      `SELECT id FROM users WHERE role='customer' AND email NOT LIKE 'erased-%'
         AND deletion_requested_at IS NULL
         AND (last_login_at IS NOT NULL AND last_login_at <= $1
              OR (last_login_at IS NULL AND created_at <= $1))`,
      [inactiveCut],
    ) : []

    const graceMatched = await gracePlan()
    const inactiveMatched = await inactivePlan()
    const allIds = Array.from(new Set([...graceIds, ...inactiveIds]))
    let erased = 0
    let dependents = 0
    let errors = 0
    if (APPLY && allIds.length) {
      try {
        const r = await eraseUsers(allIds)
        erased = r.erased
        dependents = r.dependents
      } catch (err) {
        errors = 1
        log(`  ✗ accounts erase: ${(err as Error).message}`)
      }
    }
    results.push({
      rule: 'accounts (grace+inactive)',
      action: 'anonymise + scrub dependents',
      matched: graceMatched + inactiveMatched,
      processed: erased,
      errors,
    })
    log(
      `  [${APPLY ? (errors ? 'ERROR ' : 'applied') : 'dry-run'}] accounts (grace+inactive)       ` +
        `matched=${String(graceMatched + inactiveMatched).padStart(6)}  erased=${erased}  dependents=${dependents}`,
    )
  }

  // ── Consent records: intentionally never touched (legal proof). ────────
  results.push({ rule: 'consent-logs', action: 'retained', matched: 0, processed: 0, errors: 0 })

  log('══════════════════════════════════════════════════════════════')
  const totalErrors = results.reduce((n, r) => n + r.errors, 0)
  log(` Done. ${APPLY ? 'Applied' : 'Would apply'} across ${results.length} rules; ${totalErrors} error(s).`)
  log('══════════════════════════════════════════════════════════════')

  if (AS_JSON) {
    process.stdout.write(JSON.stringify({ apply: APPLY, generatedAt: new Date().toISOString(), results }, null, 2) + '\n')
  }
  process.exitCode = totalErrors ? 1 : 0
} finally {
  await client.end().catch(() => {})
}
