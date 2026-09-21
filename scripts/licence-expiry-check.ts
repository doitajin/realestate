/**
 * Daily licence-expiry alert (Royal Decree 79/2025 — Broker / Agent Licensing).
 *
 * Scans the `agents` and `developers` collections for licences that are expired
 * or expiring within `LICENCE_WARNING_DAYS` (see `src/lib/licence.ts`) and alerts
 * every admin/super-admin via the in-app notification system (`notifyUser`).
 *
 * Dry-run by default — it only reports what *would* be alerted. Pass `--apply`
 * to actually send the notifications. Mirrors the convention used by
 * `scripts/retention-cleanup.ts`.
 *
 * Register it as a scheduled job via `scripts/job-runner.ts` (`JOBS`) or a cron
 * line (`npx tsx scripts/licence-expiry-check.ts --apply`).
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { isLicenceExpired, isLicenceExpiringSoon, LICENCE_WARNING_DAYS } from '@/lib/licence'
import { notifyUser } from '@/lib/notify'

type LicenceCollection = 'agents' | 'developers'

type Flagged = {
  collection: LicenceCollection
  id: number
  name: string
  licenceNumber?: string | null
  expiry?: string | null
  state: 'expired' | 'expiring'
}

const HELP = `Licence expiry alert (Royal Decree 79/2025)

  --apply      actually send alerts to admins (default: dry-run, report only)
  --json       emit a machine-readable summary
  --help       this message`

async function main(): Promise<void> {
  const argv = process.argv.slice(2)
  if (argv.includes('--help')) {
    console.log(HELP)
    return
  }
  const apply = argv.includes('--apply')
  const asJson = argv.includes('--json')

  const payload = await getPayload({ config: await config })
  const now = new Date()

  const admins = await payload.find({
    collection: 'users',
    where: { role: { in: ['admin', 'super_admin'] } },
    limit: 1000,
    depth: 0,
    overrideAccess: true,
  })
  const adminIds = admins.docs.map((u: { id: number }) => u.id)

  const flagged: Flagged[] = []

  const collections: LicenceCollection[] = ['agents', 'developers']
  for (const collection of collections) {
    const res = await payload.find({
      collection,
      limit: 1000,
      depth: 0,
      overrideAccess: true,
    })
    for (const doc of res.docs as Array<Record<string, unknown>>) {
      const expiry = (doc.licenseExpiryDate as string | undefined) ?? null
      const name = (doc.name as string | undefined) ?? `#${doc.id}`
      const licenceNumber =
        (doc.licenseNumber as string | undefined) ??
        (doc.developerLicenseNumber as string | undefined) ??
        null

      if (isLicenceExpired(expiry, now)) {
        flagged.push({ collection, id: doc.id as number, name, licenceNumber, expiry, state: 'expired' })
      } else if (isLicenceExpiringSoon(expiry, now)) {
        flagged.push({ collection, id: doc.id as number, name, licenceNumber, expiry, state: 'expiring' })
      }
    }
  }

  let sent = 0
  if (apply && adminIds.length > 0) {
    for (const f of flagged) {
      const kind = f.collection === 'agents' ? 'broker' : 'developer'
      const verb = f.state === 'expired' ? 'has expired' : `expires within ${LICENCE_WARNING_DAYS} days`
      const licence = f.licenceNumber ? ` (licence ${f.licenceNumber})` : ''
      const when = f.expiry ? ` on ${new Date(f.expiry).toISOString().slice(0, 10)}` : ''

      const title = {
        en: `Licence ${f.state}: ${f.name}`,
        ar: `انتهت صلاحية الترخيص: ${f.name}`,
      }
      const message = {
        en: `The ${kind} licence${licence} for ${f.name} ${verb}${when}.`,
        ar: `ترخيص ${kind === 'agents' ? 'الوسيط' : 'المطور'}${licence} لـ ${f.name} ${
          f.state === 'expired' ? 'انتهت صلاحيته' : `ينتهي خلال ${LICENCE_WARNING_DAYS} يوم`
        }${when}.`,
      }

      for (const adminId of adminIds) {
        await notifyUser({
          payload,
          userId: adminId,
          title,
          message,
          type: 'system',
          link: `/admin/collections/${f.collection}/${f.id}`,
        })
        sent += 1
      }
    }
  }

  await payload.destroy()
  // `getPayload` leaves background handles (jobs queue, email transport) open,
  // so the event loop never drains on its own. This is a CLI/cron entrypoint —
  // exit explicitly once the work is done.
  process.exit(0)

  const summary = {
    mode: apply ? 'apply' : 'dry-run',
    warningDays: LICENCE_WARNING_DAYS,
    adminsNotified: adminIds.length,
    flagged: flagged.length,
    wouldSend: flagged.length * adminIds.length,
    sent,
    items: flagged,
  }

  if (asJson) {
    console.log(JSON.stringify(summary, null, 2))
  } else {
    console.log(`\nLicence expiry alert — ${apply ? 'APPLY' : 'DRY RUN'}`)
    console.log(
      `warning window: ${LICENCE_WARNING_DAYS}d | admins: ${adminIds.length} | flagged: ${flagged.length}`,
    )
    for (const f of flagged) {
      console.log(
        `  [${f.state}] ${f.collection} #${f.id} ${f.name} (lic ${f.licenceNumber ?? '-'}) expiry ${f.expiry ?? 'none'}`,
      )
    }
    console.log(
      apply ? `Alerts sent: ${sent}` : `Would send: ${flagged.length * adminIds.length} (run with --apply)`,
    )
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
