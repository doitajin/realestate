import type { Payload, Where } from 'payload'

/** The three entities that can be reviewed. */
export type ReviewTargetType = 'property' | 'agent' | 'project'

/**
 * Per-target criteria. Keys are intentionally short — they become the
 * `ratingSummary.*` column names on each target document.
 */
export const REVIEW_CRITERIA: Record<ReviewTargetType, readonly string[]> = {
  property: ['value', 'location', 'condition', 'accuracy'],
  agent: ['responsiveness', 'knowledge', 'professionalism'],
  project: ['value', 'amenities', 'constructionQuality', 'location'],
}

/**
 * Collection each target type lives in. Agent reviews target `users` because
 * that is what every existing linkage points at — `enquiries.assignedAgent`,
 * `viewing-requests.assignedAgent`, `properties.assignedAgent` and the public
 * /agents listing are all keyed on the agent *user* id.
 */
export const REVIEW_TARGET_COLLECTION: Record<ReviewTargetType, 'properties' | 'users' | 'projects'> =
  {
    property: 'properties',
    agent: 'users',
    project: 'projects',
  }

export const REVIEW_CRITERIA_GROUP: Record<ReviewTargetType, string> = {
  property: 'propertyCriteria',
  agent: 'agentCriteria',
  project: 'projectCriteria',
}

/** Relationship values arrive as either a bare id or a populated object. */
export function relationId(value: unknown): string | number | null {
  if (value === null || value === undefined || value === '') return null
  if (typeof value === 'object') {
    const id = (value as { id?: unknown }).id
    return id === undefined ? null : (id as string | number)
  }
  return value as string | number
}

/** The FK field on `reviews` that points at a given target type. */
export function targetFieldName(targetType: ReviewTargetType): 'property' | 'agent' | 'project' {
  return targetType as 'property' | 'agent' | 'project'
}

/** Where fragment selecting reviews for one target. */
export function targetWhere(targetType: ReviewTargetType, targetId: string | number): Where {
  return { [targetFieldName(targetType)]: { equals: targetId } } as Where
}

/** Resolve a review doc (or raw create payload) to its target. */
export function getReviewTarget(
  review: Record<string, any> | null | undefined,
): { targetType: ReviewTargetType; targetId: string | number } | null {
  if (!review) return null
  const property = relationId(review.property)
  if (property !== null) return { targetType: 'property', targetId: property }
  const agent = relationId(review.agent)
  if (agent !== null) return { targetType: 'agent', targetId: agent }
  const project = relationId(review.project)
  if (project !== null) return { targetType: 'project', targetId: project }
  return null
}

/** Read the criteria sub-object that applies to this review's target type. */
export function criteriaOf(
  review: Record<string, any> | null | undefined,
  targetType: ReviewTargetType,
): Record<string, unknown> | null {
  const group = review?.[REVIEW_CRITERIA_GROUP[targetType]]
  return group && typeof group === 'object' ? (group as Record<string, unknown>) : null
}

export const REVIEW_STATUSES = ['pending', 'approved', 'rejected', 'flagged'] as const
export type ReviewStatus = (typeof REVIEW_STATUSES)[number]

/**
 * Recalculate the denormalized `ratingSummary` group on a target document.
 * Only `approved` reviews count, so a rejection or un-approval must also
 * trigger a recompute — not just an approval.
 */
export async function recomputeRatingSummary(
  payload: Payload,
  targetType: ReviewTargetType,
  targetId: string | number,
): Promise<void> {
  const collection = REVIEW_TARGET_COLLECTION[targetType]
  if (!collection || targetId === null || targetId === undefined) return

  let docs: Array<Record<string, any>> = []
  try {
    const result = await payload.find({
      collection: 'reviews',
      where: {
        and: [targetWhere(targetType, targetId), { status: { equals: 'approved' } }],
      } as Where,
      limit: 0,
      depth: 0,
      overrideAccess: true,
    })
    docs = (result.docs ?? []) as Array<Record<string, any>>
  } catch {
    return
  }

  const criteria = REVIEW_CRITERIA[targetType]
  const distribution: Record<string, number> = { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 }
  const tally: Record<string, { sum: number; n: number }> = {}
  let overallSum = 0

  for (const doc of docs) {
    const overall = Number(doc.overall)
    if (overall >= 1 && overall <= 5) {
      overallSum += overall
      const bucket = String(Math.round(overall))
      distribution[bucket] = (distribution[bucket] ?? 0) + 1
    }

    const group = criteriaOf(doc, targetType)
    if (!group) continue
    for (const key of criteria) {
      const value = Number(group[key])
      if (value >= 1 && value <= 5) {
        tally[key] = tally[key] ?? { sum: 0, n: 0 }
        tally[key].sum += value
        tally[key].n += 1
      }
    }
  }

  const count = docs.length
  const round1 = (n: number) => Math.round(n * 10) / 10

  const ratingSummary: Record<string, unknown> = {
    average: count ? round1(overallSum / count) : 0,
    count,
    distribution,
  }
  for (const key of criteria) {
    const t = tally[key]
    ratingSummary[key] = t && t.n ? round1(t.sum / t.n) : 0
  }

  try {
    await payload.update({
      collection,
      id: targetId as any,
      data: { ratingSummary } as any,
      depth: 0,
      overrideAccess: true,
      context: { skipRatingRecalc: true },
    })
  } catch {
    // Target may have been deleted, or the update rejected. Aggregates are
    // derived data — never block the review write because of them.
  }
}
