import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { LICENCE_WARNING_DAYS, isLicenceExpired, isLicenceExpiringSoon } from '../src/lib/licence'
import { notifyUser } from '../src/lib/notify'

/**
 * Licence expiry watchdog (Royal Decree 79/2025).
 *
 * Real estate brokerage and development may only be performed under a licence
 * that is in force, so admins are alerted when an agent or developer licence
 * has expired or expires within the next `LICENCE_WARNING_DAYS` days.
 *
 * Usage:
 *   npx tsx scripts/licence-expiry-check.ts
 *
 * Schedule it daily. Exit code is always 0 so a cron failure does not page
 * anyone; the notification channel is the alerting mechanism.
 */
async function main() {
  const payload = await getPayload({ config: await config })
  console.log('--- Licence expiry check ---')

  const admins = await payload.find({
    collection: 'users',
    where: { role: { in: ['admin', 'super_admin'] } },
    limit: 100,
    depth: 0,
    overrideAccess: true,
  })

  if (admins.docs.length === 0) {
    console.log('No admin users found — nothing to notify.')
    return
  }

  const flagged: string[] = []

  const agents = await payload.find({
    collection: 'agents',
    where: { licenseExpiryDate: { exists: true } },
    limit: 500,
    depth: 0,
    overrideAccess: true,
  })

  for (const agent of agents.docs as any[]) {
    const expiry = agent.licenseExpiryDate
    const name = typeof agent.name === 'string' ? agent.name : agent.name?.en ?? `Agent #${agent.id}`
    if (isLicenceExpired(expiry)) {
      flagged.push(`EXPIRED  agent  ${name} — licence ${agent.licenseNumber ?? '?'} (${expiry})`)
    } else if (isLicenceExpiringSoon(expiry)) {
      flagged.push(`EXPIRING agent  ${name} — licence ${agent.licenseNumber ?? '?'} (${expiry})`)
    }
  }

  const developers = await payload.find({
    collection: 'developers',
    where: { licenseExpiryDate: { exists: true } },
    limit: 500,
    depth: 0,
    overrideAccess: true,
  })

  for (const developer of developers.docs as any[]) {
    const expiry = developer.licenseExpiryDate
    if (isLicenceExpired(expiry)) {
      flagged.push(`EXPIRED  developer ${developer.name} — licence ${developer.developerLicenseNumber ?? '?'} (${expiry})`)
    } else if (isLicenceExpiringSoon(expiry)) {
      flagged.push(`EXPIRING developer ${developer.name} — licence ${developer.developerLicenseNumber ?? '?'} (${expiry})`)
    }
  }

  if (flagged.length === 0) {
    console.log(`No licences expired or expiring within ${LICENCE_WARNING_DAYS} days.`)
    return
  }

  console.log(flagged.join('\n'))

  for (const admin of admins.docs as any[]) {
    const lang: 'en' | 'ar' = admin.preferredLanguage === 'ar' ? 'ar' : 'en'
    await notifyUser({
      payload,
      userId: Number(admin.id),
      title:
        lang === 'ar'
          ? 'تنبيه: رخص عقارية منتهية أو قاربت الانتهاء'
          : 'Real estate licences expired or expiring soon',
      message: {
        en: `${flagged.length} licence(s) need attention:\n${flagged.join('\n')}`,
        ar: `يوجد ${flagged.length} رخصة تحتاج إلى مراجعة.`,
      },
      type: 'system',
      link: '/admin/collections/agents',
      email: admin.email,
    }).catch((err) => console.error(`[notify] admin ${admin.id} failed:`, err))
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
