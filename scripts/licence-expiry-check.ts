/**
 * Licence-expiry compliance check (Oman Real Estate Regulatory Law / Royal Decree 79/2025).
 *
 * Scans `agents` and `developers` for expired licences or licences expiring within
 * `LICENCE_WARN_DAYS` (default 30) and notifies active admins (and the agent user
 * for agent licences) when `--apply` is passed.
 *
 * Usage:
 *   npx tsx scripts/licence-expiry-check.ts          # dry-run report
 *   npx tsx scripts/licence-expiry-check.ts --apply  # send notifications
 *   npx tsx scripts/licence-expiry-check.ts --json   # JSON output
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { notifyUser } from '../src/lib/notify'
import { relationshipId } from '../src/lib/documentAccess'
import { localizedValue } from '../src/lib/savedSearch'

const APPLY = process.argv.includes('--apply')
const AS_JSON = process.argv.includes('--json')
const WARN_DAYS = Number(process.env.LICENCE_WARN_DAYS ?? 30)

const log = (...args: unknown[]) => {
  if (!AS_JSON) console.log(...args)
}

type Finding = {
  collection: 'agents' | 'developers'
  id: number | string
  name: string
  licenseNumber: string
  expiryDate: string
  daysRemaining: number
  state: 'expired' | 'expiring_soon'
  agentUserId?: number | null
}

async function main() {
  const payload = await getPayload({ config: await config })
  const now = Date.now()
  const horizonMs = WARN_DAYS * 86_400_000
  const findings: Finding[] = []

  const [agentsRes, developersRes, adminsRes] = await Promise.all([
    payload.find({
      collection: 'agents',
      where: { licenseExpiryDate: { exists: true } },
      limit: 500,
      depth: 0,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'developers',
      where: { licenseExpiryDate: { exists: true } },
      limit: 500,
      depth: 0,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'users',
      where: {
        and: [{ role: { in: ['admin', 'super_admin'] } }, { status: { equals: 'active' } }],
      },
      limit: 20,
      depth: 0,
      overrideAccess: true,
    }),
  ])

  for (const agent of agentsRes.docs as any[]) {
    if (!agent.licenseExpiryDate) continue
    const ts = new Date(agent.licenseExpiryDate).getTime()
    if (Number.isNaN(ts)) continue
    const diff = ts - now
    if (diff <= horizonMs) {
      const uid = relationshipId(agent.user)
      findings.push({
        collection: 'agents',
        id: agent.id,
        name: localizedValue(agent.name) || String(agent.id),
        licenseNumber: agent.licenseNumber || 'N/A',
        expiryDate: new Date(ts).toISOString().slice(0, 10),
        daysRemaining: Math.ceil(diff / 86_400_000),
        state: diff <= 0 ? 'expired' : 'expiring_soon',
        agentUserId: uid !== null ? Number(uid) : null,
      })
    }
  }

  for (const dev of developersRes.docs as any[]) {
    if (!dev.licenseExpiryDate) continue
    const ts = new Date(dev.licenseExpiryDate).getTime()
    if (Number.isNaN(ts)) continue
    const diff = ts - now
    if (diff <= horizonMs) {
      findings.push({
        collection: 'developers',
        id: dev.id,
        name: localizedValue(dev.name) || String(dev.id),
        licenseNumber: dev.developerLicenseNumber || 'N/A',
        expiryDate: new Date(ts).toISOString().slice(0, 10),
        daysRemaining: Math.ceil(diff / 86_400_000),
        state: diff <= 0 ? 'expired' : 'expiring_soon',
      })
    }
  }

  log(`Licence expiry check (${APPLY ? 'APPLY' : 'DRY RUN'}) — window=${WARN_DAYS}d`)
  log(`Matched ${findings.length} record(s).`)

  let notified = 0
  if (APPLY && findings.length > 0) {
    for (const item of findings) {
      const entityEn = item.collection === 'agents' ? 'Agent' : 'Developer'
      const entityAr = item.collection === 'agents' ? 'الوكيل' : 'المطور'
      const statusEn =
        item.state === 'expired'
          ? `expired on ${item.expiryDate}`
          : `expires on ${item.expiryDate} (${item.daysRemaining}d remaining)`
      const statusAr =
        item.state === 'expired'
          ? `منتهي الصلاحية في ${item.expiryDate}`
          : `ينتهي في ${item.expiryDate} (متبقي ${item.daysRemaining} يوم)`

      const title = {
        en: `${entityEn} licence ${item.state === 'expired' ? 'expired' : 'expiring soon'}: ${item.name}`,
        ar: `ترخيص ${entityAr} ${item.state === 'expired' ? 'منتهي الصلاحية' : 'قارب على الانتهاء'}: ${item.name}`,
      }
      const message = {
        en: `${entityEn} ${item.name} (Licence ${item.licenseNumber}) ${statusEn}.`,
        ar: `ترخيص ${entityAr} ${item.name} (رقم ${item.licenseNumber}) ${statusAr}.`,
      }

      for (const admin of adminsRes.docs as any[]) {
        await notifyUser({
          payload,
          userId: Number(admin.id),
          title,
          message,
          type: 'system',
          link: `/admin/collections/${item.collection}/${item.id}`,
          email: admin.email,
        })
        notified++
      }

      if (item.agentUserId) {
        await notifyUser({
          payload,
          userId: item.agentUserId,
          title,
          message,
          type: 'system',
          link: '/dashboard/agent/profile',
        })
        notified++
      }
    }
  }

  if (AS_JSON) {
    process.stdout.write(
      JSON.stringify({ apply: APPLY, warnDays: WARN_DAYS, matched: findings.length, notified, findings }, null, 2) + '\n',
    )
  }
  process.exit(0)
}

main().catch((err) => {
  console.error('[licence-expiry-check] error:', err)
  process.exit(1)
})
