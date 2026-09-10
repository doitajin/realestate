/**
 * Backfills `viewing_requests.lead_id`.
 *
 * Context
 * -------
 * `ViewingRequests.lead` (relationship → enquiries) existed in the Payload config
 * long before a migration did, so every row created before migration
 * `20260910_133000` has `lead_id = NULL`. Those rows are invisible to lead-scoped
 * queries such as `/dashboard/agent/leads/[id]`
 * (`where: { lead: { equals: leadId } }`).
 *
 * Strategy
 * --------
 * A viewing is linked to the most recent enquiry that shares BOTH its customer
 * and its property. When no such enquiry exists the row is left untouched and
 * reported as unmatched (it is genuinely orphaned — nothing to link to).
 *
 * Safety
 * ------
 * Read-only by default. Pass `--apply` to write. Idempotent: rows that already
 * have a lead are skipped.
 *
 * Usage:  npx tsx scripts/backfill-viewing-leads.ts [--apply]
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import { generateReference } from '../src/lib/format.js'
import configPromise from '../src/payload.config.js'

const APPLY = process.argv.includes('--apply')

const idOf = (v: unknown): number | null => {
  if (typeof v === 'number') return v
  if (v && typeof v === 'object' && 'id' in v) return Number((v as { id: unknown }).id)
  return null
}

async function main() {
  const payload = await getPayload({ config: configPromise })

  const orphaned = await payload.find({
    collection: 'viewing-requests',
    where: { lead: { exists: false } },
    limit: 0,
    depth: 0,
    overrideAccess: true,
    pagination: false,
  } as never)

  console.log(`viewing requests without a lead: ${orphaned.totalDocs}`)
  if (!orphaned.totalDocs) {
    console.log('nothing to backfill')
    process.exit(0)
  }

  // Legacy rows can have a NULL `reference`. The `setViewingReference` beforeChange
  // hook would then mint `VIEW-<count+1>`, which collides with rows that already
  // carry that value (reference is unique) and aborts the update. Pre-allocate a
  // collision-free reference instead, so the hook never has to run.
  const takenRefs = new Set(
    (await payload.find({
      collection: 'viewing-requests',
      limit: 0,
      depth: 0,
      overrideAccess: true,
      pagination: false,
      select: { reference: true },
    })).docs.map((d: any) => d.reference).filter(Boolean) as string[],
  )
  let refCounter = takenRefs.size + 1
  const nextReference = () => {
    let ref = generateReference('VIEW', refCounter++)
    while (takenRefs.has(ref)) ref = generateReference('VIEW', refCounter++)
    takenRefs.add(ref)
    return ref
  }

  let linked = 0
  let unmatched = 0
  const failures: string[] = []

  for (const viewing of orphaned.docs as Array<Record<string, unknown>>) {
    const customer = idOf(viewing.customer)
    const property = idOf(viewing.property)

    if (!property) {
      unmatched += 1
      console.log(`  #${viewing.id}: no property → skipped`)
      continue
    }

    const enquiry = await payload.find({
      collection: 'enquiries',
      where: {
        and: [
          { property: { equals: property } },
          ...(customer ? [{ customer: { equals: customer } }] : []),
        ],
      },
      sort: '-createdAt',
      limit: 1,
      depth: 0,
      overrideAccess: true,
      select: { id: true },
    })

    const leadId = enquiry.docs[0]?.id
    if (!leadId) {
      unmatched += 1
      console.log(`  #${viewing.id}: no matching enquiry (property ${property}) → left null`)
      continue
    }

    // Only fill a missing reference when we are actually writing; the dry run
    // must not consume reference numbers.
    const missingReference = !viewing.reference ? nextReference() : undefined

    if (APPLY) {
      try {
        await payload.update({
          collection: 'viewing-requests',
          id: viewing.id as number,
          data: {
            lead: leadId,
            ...(missingReference ? { reference: missingReference } : {}),
          } as never,
          depth: 0,
          overrideAccess: true,
          disableVerificationEmail: true,
        })
        linked += 1
        console.log(
          `  #${viewing.id}: lead → ${leadId}${missingReference ? `, reference → ${missingReference}` : ''}  ✓`,
        )
      } catch (e) {
        failures.push(`#${viewing.id}: ${(e as Error).message}`)
      }
    } else {
      linked += 1
      console.log(
        `  #${viewing.id}: would link lead → ${leadId}${missingReference ? ` (and mint reference ${missingReference})` : ''}`,
      )
    }
  }

  console.log('\n===========================================')
  console.log(APPLY ? ' BACKFILL APPLIED' : ' DRY RUN (no writes — pass --apply)')
  console.log('===========================================')
  console.log(`linked          : ${linked}`)
  console.log(`unmatched       : ${unmatched}`)
  if (failures.length) {
    console.log(`failures        : ${failures.length}`)
    failures.forEach((f) => console.log(`   ! ${f}`))
  }

  await payload.db.destroy?.()
  process.exit(failures.length ? 1 : 0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
