import { APIError } from 'payload'
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'
import { t } from '@/i18n'
import { writeAudit } from '@/lib/audit'
import { checkReviewEligibility, hasExistingReview } from '@/lib/reviewEligibility'
import {
  REVIEW_CRITERIA,
  criteriaOf,
  getReviewTarget,
  recomputeRatingSummary,
  relationId,
} from '@/lib/reviewShared'

const TARGET_FIELDS = ['property', 'agent', 'project'] as const

function langOf(req: any): 'en' | 'ar' {
  return req?.user?.preferredLanguage === 'ar' ? 'ar' : 'en'
}

/**
 * Exactly one of property / agent / project must be set, and it decides
 * `targetType`. Runs before validate so the admin form and the REST API share
 * one rule.
 */
export const normalizeReviewTarget = ({ data, req, operation }: any) => {
  const draft: Record<string, any> = (data ?? {}) as Record<string, any>

  if (operation === 'update') {
    // Targets are immutable once created (field-level `update` access also
    // blocks this for non-admins); just keep targetType in sync.
    const existing = getReviewTarget(draft)
    if (existing) draft.targetType = existing.targetType
    return draft
  }

  const set = TARGET_FIELDS.filter((f) => draft[f] !== undefined && draft[f] !== null && draft[f] !== '')
  if (set.length !== 1) {
    throw new APIError(t('reviews.error.oneTarget', langOf(req)), 400, undefined, true)
  }
  draft.targetType = set[0]

  // Drop the unused criteria group so the payload stays clean.
  for (const key of ['propertyCriteria', 'agentCriteria', 'projectCriteria']) {
    if (key !== `${draft.targetType}Criteria`) delete draft[key]
  }
  return draft
}

/**
 * Server-side gate: a customer may only review a target they actually
 * interacted with, and only once. Staff (admin / super_admin) bypass this so
 * they can seed or correct records from the admin panel.
 */
export const enforceReviewRules = async ({ data, req, operation }: any) => {
  const draft: Record<string, any> = (data ?? {}) as Record<string, any>
  const user = req?.user as { id?: string | number; role?: string } | undefined

  if (operation !== 'create') {
    // Customers must not be able to move a review to another target or
    // reassign it. Field-level access covers most of this; belt and braces.
    if (user && user.role === 'customer') {
      for (const f of TARGET_FIELDS) delete draft[f]
      delete draft.customer
      delete draft.verifiedInteraction
      delete draft.sourceEnquiry
      delete draft.sourceViewing
    }
    return draft
  }

  if (user?.id) draft.customer = draft.customer ?? user.id

  const target = getReviewTarget(draft)
  if (!target) return draft

  const role = user?.role
  const isStaff = role === 'admin' || role === 'super_admin'

  if (!isStaff) {
    if (!draft.customer) {
      throw new APIError(t('reviews.error.loginRequired', langOf(req)), 401, undefined, true)
    }

    const already = await hasExistingReview(req.payload, {
      customerId: draft.customer,
      targetType: target.targetType,
      targetId: target.targetId,
    })
    if (already) {
      throw new APIError(t('reviews.error.alreadyReviewed', langOf(req)), 409, undefined, true)
    }

    const eligibility = await checkReviewEligibility(req.payload, {
      customerId: draft.customer,
      role,
      targetType: target.targetType,
      targetId: target.targetId,
    })
    if (!eligibility.eligible) {
      throw new APIError(t('reviews.error.notEligible', langOf(req)), 403, undefined, true)
    }

    draft.verifiedInteraction = true
    draft.sourceEnquiry = eligibility.sourceEnquiry ?? null
    draft.sourceViewing = eligibility.sourceViewing ?? null
  }

  // Nobody self-publishes: a customer-submitted review always starts pending.
  // Staff may set a status explicitly when seeding from the admin panel.
  if (!isStaff) draft.status = 'pending'

  // Criteria must belong to this target type and sit in a 1-5 range.
  const groupKey = `${target.targetType}Criteria`
  const group = (draft[groupKey] ?? {}) as Record<string, unknown>
  for (const key of REVIEW_CRITERIA[target.targetType]) {
    const value = Number(group[key])
    if (!Number.isFinite(value) || value < 1 || value > 5) {
      throw new APIError(t('reviews.error.criteriaRequired', langOf(req)), 400, undefined, true)
    }
  }

  const overall = Number(draft.overall)
  if (!Number.isFinite(overall) || overall < 1 || overall > 5) {
    throw new APIError(t('reviews.error.overallRequired', langOf(req)), 400, undefined, true)
  }

  return draft
}

/** Stamp who moderated a review whenever the status moves. */
export const stampReviewModeration = ({ data, previousDoc, req, operation }: any) => {
  const draft: Record<string, any> = (data ?? {}) as Record<string, any>
  if (operation !== 'update') return draft

  // Customers may edit a pending review — that is not a moderation event.
  const isStaff =
    req.user?.role === 'admin' || req.user?.role === 'super_admin'
  if (draft.status && draft.status !== previousDoc?.status && isStaff) {
    draft.moderatedBy = req.user?.id ?? previousDoc?.moderatedBy
    draft.moderatedAt = new Date().toISOString()
  }
  return draft
}

/** Recompute the target's denormalized `ratingSummary` after any write. */
export const syncRatingSummaryAfterChange: CollectionAfterChangeHook = async ({
  doc,
  previousDoc,
  req,
}) => {
  if (req.context?.skipRatingRecalc) return doc

  const next = getReviewTarget(doc as Record<string, any>)
  const previous = getReviewTarget(previousDoc as Record<string, any>)

  if (next) await recomputeRatingSummary(req.payload, next.targetType, next.targetId)
  if (
    previous &&
    (!next || previous.targetType !== next.targetType || previous.targetId !== next.targetId)
  ) {
    await recomputeRatingSummary(req.payload, previous.targetType, previous.targetId)
  }

  if (previousDoc && (previousDoc as any).status !== (doc as any).status) {
    await writeAudit(req.payload, {
      actor: req.user,
      action: `review_${(doc as any).status}` as any,
      resource: 'reviews',
      resourceId: (doc as any).id,
      oldValue: { status: (previousDoc as any).status },
      newValue: { status: (doc as any).status },
      req,
    })
  }

  return doc
}

export const syncRatingSummaryAfterDelete: CollectionAfterDeleteHook = async ({ doc, req }) => {
  const target = getReviewTarget(doc as Record<string, any>)
  if (target) await recomputeRatingSummary(req.payload, target.targetType, target.targetId)
  return doc
}

/** Exposed for the public read path: a display-ready criteria breakdown. */
export function criteriaBreakdown(review: Record<string, any> | null | undefined) {
  const target = getReviewTarget(review)
  if (!target) return []
  const group = criteriaOf(review, target.targetType) ?? {}
  return REVIEW_CRITERIA[target.targetType].map((key) => ({
    key,
    score: Number(group[key]) || 0,
  }))
}

export { relationId }
