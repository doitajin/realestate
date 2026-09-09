import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

/**
 * Follow-up overdue checker.
 *
 * Flips `status` from `pending` or `in_progress` to `overdue` when `dueDate`
 * is in the past. This makes the `overdue` status queryable and reportable,
 * instead of being purely computed at read time.
 *
 * Usage:
 *   npx tsx scripts/follow-up-overdue-check.ts
 *
 * Schedule it daily (e.g. via cron or Vercel cron).
 */
async function main() {
  const payload = await getPayload({ config: await config })
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  let page = 1
  let totalUpdated = 0

  while (true) {
    const result = await payload.find({
      collection: 'follow-ups',
      where: {
        and: [
          { status: { in: ['pending', 'in_progress'] } },
          { dueDate: { less_than: today.toISOString() } },
        ],
      },
      sort: 'id',
      limit: 100,
      page,
      depth: 0,
      overrideAccess: true,
    })

    if (result.docs.length === 0) break

    for (const doc of result.docs as any[]) {
      await payload
        .update({
          collection: 'follow-ups',
          id: doc.id,
          data: { status: 'overdue' },
          overrideAccess: true,
          depth: 0,
        })
        .then(() => {
          totalUpdated++
          console.log(`[overdue] #${doc.id} "${doc.title}" → overdue`)
        })
        .catch((err) => {
          console.error(`[overdue] #${doc.id} failed:`, err?.message)
        })
    }

    if (page >= result.totalPages) break
    page++
  }

  console.log(`--- Follow-up overdue check complete: ${totalUpdated} updated ---`)
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
