/**
 * Backfill `users.lastLoginAt` from the session history.
 *
 * Until `stampLastLoginAt` (src/hooks/userLogin.hooks.ts) existed, nothing wrote
 * `lastLoginAt`, so the Security & Audit Center's "Last login" showed "—" for
 * every account — including the super admin reading the panel. New logins are
 * stamped from now on; this script recovers the accounts that had already
 * signed in.
 *
 * Source of truth: `users_sessions.createdAt`. Payload appends a session row at
 * the moment credentials are accepted (before the JWT is signed), so the newest
 * row per user is the last successful login. Users who never signed in, or
 * whose sessions were cleared (a status change empties `sessions`), stay NULL —
 * that is honest, and the panel renders "—" for them.
 *
 * Dry-run by default — it only reports what it *would* write. Pass `--apply` to
 * write. Mirrors the convention in `scripts/licence-expiry-check.ts`.
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '@/payload.config'

const HELP = `Backfill users.lastLoginAt from session history

  --apply      write the recovered timestamps (default: dry-run, report only)
  --json       emit a machine-readable summary
  --help       this message`

type Row = { id: number | string; email?: string | null; lastLoginAt: string; sessions: number }

async function main(): Promise<void> {
  const argv = process.argv.slice(2)
  if (argv.includes('--help')) {
    console.log(HELP)
    return
  }
  const apply = argv.includes('--apply')
  const asJson = argv.includes('--json')

  const payload = await getPayload({ config: await config })

  const users = await payload.find({
    collection: 'users',
    depth: 0,
    limit: 0,
    pagination: false,
    overrideAccess: true,
    // `sessions.read` is owner-only; overrideAccess is what lets this script see
    // other accounts' session rows.
  })

  const candidates: Row[] = []
  let skippedAlreadySet = 0
  let skippedNoSession = 0
  let skippedInactive = 0

  for (const user of users.docs as any[]) {
    // A non-active account cannot log in, and writing would additionally trip
    // the collection's `beforeChange` (a non-active status empties `sessions`).
    if (user.status !== 'active') {
      skippedInactive += 1
      continue
    }
    if (user.lastLoginAt) {
      skippedAlreadySet += 1
      continue
    }
    const stamps = (user.sessions ?? [])
      .map((session: any) => Date.parse(session?.createdAt))
      .filter((ms: number) => Number.isFinite(ms))
    if (!stamps.length) {
      skippedNoSession += 1
      continue
    }
    candidates.push({
      id: user.id,
      email: user.email,
      lastLoginAt: new Date(Math.max(...stamps)).toISOString(),
      sessions: stamps.length,
    })
  }

  let written = 0
  const failures: { id: number | string; error: string }[] = []

  for (const row of candidates) {
    if (!apply) continue
    try {
      await payload.update({
        collection: 'users',
        id: row.id as any,
        data: { lastLoginAt: row.lastLoginAt },
        depth: 0,
        overrideAccess: true,
        // Same opt-out as the login hook: a last-login stamp must not invalidate
        // the public agents cache.
        context: { skipAgentCacheRevalidate: true },
      })
      written += 1
    } catch (err) {
      failures.push({ id: row.id, error: err instanceof Error ? err.message : String(err) })
    }
  }

  if (asJson) {
    console.log(
      JSON.stringify(
        { apply, candidates, written, failures, skippedAlreadySet, skippedNoSession, skippedInactive },
        null,
        2,
      ),
    )
  } else {
    console.log(`\nBackfill users.lastLoginAt — ${apply ? 'APPLY' : 'DRY RUN'}`)
    console.log(
      `scanned ${users.docs.length} users | recoverable ${candidates.length} | ` +
        `already set ${skippedAlreadySet} | never signed in ${skippedNoSession} | inactive ${skippedInactive}`,
    )
    for (const row of candidates) {
      console.log(
        `  #${row.id} ${row.email ?? '(no email)'} -> ${row.lastLoginAt} (${row.sessions} session(s))`,
      )
    }
    for (const f of failures) console.log(`  FAILED #${f.id}: ${f.error}`)
    console.log(apply ? `Written: ${written}` : `Would write: ${candidates.length} (run with --apply)`)
  }

  await payload.destroy()
  // `getPayload` leaves background handles (jobs queue, email transport) open,
  // so the event loop never drains on its own. This is a CLI entrypoint — exit
  // explicitly once the work is done.
  process.exit(0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
