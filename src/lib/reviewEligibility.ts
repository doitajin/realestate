import type { Payload, Where } from 'payload'
import type { ReviewTargetType } from './reviewShared'

export interface EligibilityResult {
  eligible: boolean
  /** Enquiry that proves the interaction, when one was found. */
  sourceEnquiry?: string | number | null
  /** Completed viewing that proves the interaction, when one was found. */
  sourceViewing?: string | number | null
  reason?: 'not_customer' | 'no_interaction' | 'already_reviewed'
}

/** Enquiry statuses that count as a real engagement with a property/agent. */
const PROPERTY_ENQUIRY_STATUSES = ['viewing_scheduled', 'negotiating', 'converted']
const AGENT_ENQUIRY_STATUSES = ['qualified', 'negotiating', 'converted']
/** Looser for projects — an early-stage project enquiry still counts. */
const PROJECT_ENQUIRY_STATUSES = ['contacted', 'qualified', 'viewing_scheduled', 'negotiating', 'converted']

async function firstId(
  payload: Payload,
  collection: 'viewing-requests' | 'enquiries',
  where: Where,
): Promise<string | number | null> {
  try {
    const result = await payload.find({
      collection,
      where,
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    const doc = result.docs?.[0] as { id?: string | number } | undefined
    return doc?.id ?? null
  } catch {
    return null
  }
}

/**
 * Does this customer have a real, recorded interaction with the target?
 *
 * Rules (see docs/17-rating-management-module.md §5). Every check reads
 * existing data — no new "review token" table is needed.
 */
export async function checkReviewEligibility(
  payload: Payload,
  args: {
    customerId: string | number
    role?: string
    targetType: ReviewTargetType
    targetId: string | number
  },
): Promise<EligibilityResult> {
  const { customerId, role, targetType, targetId } = args

  if (role && role !== 'customer') {
    // Staff create reviews through the admin UI and bypass the gate.
    return { eligible: true }
  }
  if (!customerId || targetId === null || targetId === undefined) {
    return { eligible: false, reason: 'no_interaction' }
  }

  const customer = { customer: { equals: customerId } }

  if (targetType === 'property') {
    const sourceViewing = await firstId(payload, 'viewing-requests', {
      and: [customer, { property: { equals: targetId } }, { status: { equals: 'completed' } }],
    })
    if (sourceViewing !== null) return { eligible: true, sourceViewing }

    const sourceEnquiry = await firstId(payload, 'enquiries', {
      and: [customer, { property: { equals: targetId } }, { status: { in: PROPERTY_ENQUIRY_STATUSES } }],
    })
    if (sourceEnquiry !== null) return { eligible: true, sourceEnquiry }

    return { eligible: false, reason: 'no_interaction' }
  }

  if (targetType === 'agent') {
    const assigned = { assignedAgent: { equals: targetId } }

    const sourceViewing = await firstId(payload, 'viewing-requests', {
      and: [customer, assigned, { status: { equals: 'completed' } }],
    })
    if (sourceViewing !== null) return { eligible: true, sourceViewing }

    const sourceEnquiry = await firstId(payload, 'enquiries', {
      and: [customer, assigned, { status: { in: AGENT_ENQUIRY_STATUSES } }],
    })
    if (sourceEnquiry !== null) return { eligible: true, sourceEnquiry }

    return { eligible: false, reason: 'no_interaction' }
  }

  // project
  const sourceEnquiry = await firstId(payload, 'enquiries', {
    and: [customer, { project: { equals: targetId } }, { status: { in: PROJECT_ENQUIRY_STATUSES } }],
  })
  if (sourceEnquiry !== null) return { eligible: true, sourceEnquiry }

  // Fall back to a completed viewing on any unit that belongs to the project.
  try {
    const units = await payload.find({
      collection: 'properties',
      where: { project: { equals: targetId } },
      limit: 0,
      depth: 0,
      overrideAccess: true,
    })
    const unitIds = (units.docs ?? []).map((d: { id: string | number }) => d.id).filter(Boolean)
    if (unitIds.length) {
      const sourceViewing = await firstId(payload, 'viewing-requests', {
        and: [
          customer,
          { property: { in: unitIds } },
          { status: { equals: 'completed' } },
        ],
      })
      if (sourceViewing !== null) return { eligible: true, sourceViewing }
    }
  } catch {
    // ignore — treated as no interaction
  }

  return { eligible: false, reason: 'no_interaction' }
}

/** Has this customer already reviewed this target? */
export async function hasExistingReview(
  payload: Payload,
  args: {
    customerId: string | number
    targetType: ReviewTargetType
    targetId: string | number
    excludeId?: string | number | null
  },
): Promise<boolean> {
  const { customerId, targetType, targetId, excludeId } = args
  const field =
    targetType === 'property' ? 'property' : targetType === 'agent' ? 'agent' : 'project'

  const and: Where[] = [{ customer: { equals: customerId } }, { [field]: { equals: targetId } }]
  if (excludeId !== null && excludeId !== undefined) {
    and.push({ id: { not_equals: excludeId } })
  }

  try {
    const result = await payload.find({
      collection: 'reviews',
      where: { and } as Where,
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    return (result.docs?.length ?? 0) > 0
  } catch {
    return false
  }
}
