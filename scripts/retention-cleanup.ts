import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

/**
 * Data retention cleanup job (Oman PDPL — storage limitation).
 *
 * Implements the retention schedule published in the privacy notice:
 *
 *   Accounts            deleted 2 years after last activity (unless already
 *                       scheduled for erasure, which uses a 30-day grace)
 *   Enquiries           anonymised after 5 years
 *   Viewing requests    deleted after 5 years
 *   Saved searches      deleted after 1 year of inactivity
 *   Notifications       deleted after 90 days
 *
 * Enquiries are anonymised rather than deleted because the Real Estate Law
 * requires transaction records to remain auditable; the personal identifiers
 * are stripped and the free-text message is removed.
 *
 * Usage:
 *   npx tsx scripts/retention-cleanup.ts            # dry run (default)
 *   npx tsx scripts/retention-cleanup.ts --apply    # actually mutate data
 *
 * Schedule it nightly (cron / CI). Every run writes a summary to stdout and to
 * the `audit-logs` collection when `--apply` is used.
 */
const DAY_MS = 24 * 60 * 60 * 1000

const RETENTION = {
  deletionGraceDays: 30,
  inactiveAccountDays: 730, // 2 years
  enquiryDays: 1825, // 5 years
  viewingDays: 1825, // 5 years
  savedSearchDays: 365, // 1 year
  notificationDays: 90,
}

const apply = process.argv.includes('--apply')

function daysAgo(days: number, from: Date = new Date()): Date {
  return new Date(from.getTime() - days * DAY_MS)
}

function toISO(date: Date): string {
  return date.toISOString()
}

async function main() {
  const payload = await getPayload({ config: await config })
  const now = new Date()
  const summary: Record<string, number> = {}

  console.log(`--- Retention cleanup (${apply ? 'APPLY' : 'DRY RUN'}) ---`)
  console.log(`Reference time: ${toISO(now)}`)

  const bump = (key: string, n: number) => {
    summary[key] = (summary[key] ?? 0) + n
  }

  // ── 1. Accounts scheduled for erasure (30-day grace elapsed) ────────────
  const eraseDue = daysAgo(RETENTION.deletionGraceDays, now)
  const pending = await payload.find({
    collection: 'users',
    where: { deletionRequestedAt: { less_than_equal: toISO(eraseDue) } },
    limit: 500,
    depth: 0,
    overrideAccess: true,
  })

  for (const user of pending.docs as any[]) {
    console.log(`[erase] user ${user.id} ${user.email}`)
    if (!apply) continue
    await payload.delete({ collection: 'users', id: user.id, overrideAccess: true })
    bump('accountsErased', 1)
  }
  bump('accountsPendingErase', pending.docs.length)

  // ── 2. Inactive accounts (2 years) ──────────────────────────────────────
  const inactiveBefore = daysAgo(RETENTION.inactiveAccountDays, now)
  const inactive = await payload.find({
    collection: 'users',
    where: {
      and: [
        { role: { equals: 'customer' } },
        { deletionRequestedAt: { exists: false } },
        { updatedAt: { less_than_equal: toISO(inactiveBefore) } },
      ],
    },
    limit: 500,
    depth: 0,
    overrideAccess: true,
  })

  for (const user of inactive.docs as any[]) {
    console.log(`[inactive] user ${user.id} last updated ${user.updatedAt}`)
    if (!apply) continue
    // Anonymise in place first so enquiries keep their audit trail, then delete.
    await payload.update({
      collection: 'users',
      id: user.id,
      overrideAccess: true,
      data: {
        name: 'Deleted user',
        phone: '',
        avatar: null,
        preferredLocations: [],
        budgetMin: null,
        budgetMax: null,
      } as any,
    })
    await payload.delete({ collection: 'users', id: user.id, overrideAccess: true })
    bump('inactiveAccountsRemoved', 1)
  }
  bump('inactiveAccountsFound', inactive.docs.length)

  // ── 3. Enquiries older than 5 years — anonymise ─────────────────────────
  const enquiryBefore = daysAgo(RETENTION.enquiryDays, now)
  const enquiries = await payload.find({
    collection: 'enquiries',
    where: { createdAt: { less_than_equal: toISO(enquiryBefore) } },
    limit: 1000,
    depth: 0,
    overrideAccess: true,
  })

  for (const enquiry of enquiries.docs as any[]) {
    if (!apply) continue
    await payload.update({
      collection: 'enquiries',
      id: enquiry.id,
      overrideAccess: true,
      data: {
        guestName: null,
        guestEmail: null,
        guestPhone: null,
        message: '[content removed under the retention policy]',
        internalNotes: null,
      } as any,
    })
    bump('enquiriesAnonymised', 1)
  }
  bump('enquiriesFound', enquiries.docs.length)

  // ── 4. Viewing requests older than 5 years — delete ─────────────────────
  const viewingBefore = daysAgo(RETENTION.viewingDays, now)
  const viewings = await payload.find({
    collection: 'viewing-requests',
    where: { createdAt: { less_than_equal: toISO(viewingBefore) } },
    limit: 1000,
    depth: 0,
    overrideAccess: true,
  })

  for (const viewing of viewings.docs as any[]) {
    if (!apply) continue
    await payload.delete({ collection: 'viewing-requests', id: viewing.id, overrideAccess: true })
    bump('viewingsDeleted', 1)
  }
  bump('viewingsFound', viewings.docs.length)

  // ── 5. Saved searches idle for 1 year — delete ──────────────────────────
  const savedBefore = daysAgo(RETENTION.savedSearchDays, now)
  const savedSearches = await payload.find({
    collection: 'saved-searches',
    where: { updatedAt: { less_than_equal: toISO(savedBefore) } },
    limit: 1000,
    depth: 0,
    overrideAccess: true,
  })

  for (const saved of savedSearches.docs as any[]) {
    if (!apply) continue
    await payload.delete({ collection: 'saved-searches', id: saved.id, overrideAccess: true })
    bump('savedSearchesDeleted', 1)
  }
  bump('savedSearchesFound', savedSearches.docs.length)

  // ── 6. Notifications older than 90 days — delete ────────────────────────
  const notificationBefore = daysAgo(RETENTION.notificationDays, now)
  const notifications = await payload.find({
    collection: 'notifications',
    where: { createdAt: { less_than_equal: toISO(notificationBefore) } },
    limit: 1000,
    depth: 0,
    overrideAccess: true,
  })

  for (const notification of notifications.docs as any[]) {
    if (!apply) continue
    await payload.delete({ collection: 'notifications', id: notification.id, overrideAccess: true })
    bump('notificationsDeleted', 1)
  }
  bump('notificationsFound', notifications.docs.length)

  // ── 7. Audit trail ──────────────────────────────────────────────────────
  console.log('--- Summary ---')
  console.log(JSON.stringify(summary, null, 2))

  if (apply) {
    await payload
      .create({
        collection: 'audit-logs',
        overrideAccess: true,
        data: {
          action: 'settings_changed',
          resource: 'retention-cleanup',
          resourceId: toISO(now),
          newValue: summary as any,
        } as any,
      })
      .catch((err) => console.error('[audit] failed to write retention log:', err))
  } else {
    console.log('Dry run completed — re-run with --apply to mutate data.')
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
