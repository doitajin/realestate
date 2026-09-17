import { slugify, generateReference } from '@/lib/format'

export const generatePropertySlug = async ({ data, originalDoc }: any) => {
  if (!data.slug && data.title) {
    const base = typeof data.title === 'string' ? data.title : (data.title as any)?.en
    if (base) data.slug = slugify(base)
  }
  return data
}

/**
 * Field-level access hides admin-only fields (status, publicationStatus,
 * verificationStatus, currency, ...) from agents on create, which also prevents
 * Payload from applying their `defaultValue`. Re-apply the safe defaults here so
 * agent-created listings always start in a valid draft state. Admins/super admins
 * who can write these fields keep whatever value they supplied.
 */
export const applyPropertyDefaults = async ({ data, operation }: any) => {
  if (operation !== 'create') return data
  if (!data.status) data.status = 'draft'
  if (!data.publicationStatus) data.publicationStatus = 'draft'
  if (!data.verificationStatus) data.verificationStatus = 'unverified'
  if (!data.currency) data.currency = 'OMR'
  if (data.featured === undefined) data.featured = false
  return data
}

export const setPropertyReferenceAndDates = async ({ data, originalDoc, req }: any) => {
  if (!originalDoc?.reference && !data.reference) {
    const { totalDocs } = await req.payload.count({
      collection: 'properties',
    })
    data.reference = generateReference('PROP', (totalDocs || 0) + 1)
  }

  if (data.status === 'published' && !data.publishedAt && originalDoc?.status !== 'published') {
    data.publishedAt = new Date().toISOString()
  }

  return data
}

/**
 * Sync `assignedAgent` (the legacy single-relationship used by queries/hooks/access)
 * from the newest primary entry in `agentAssignments[]`.
 */
export const syncPrimaryAgent = async ({ data }: any) => {
  if (Array.isArray(data.agentAssignments) && data.agentAssignments.length) {
    const primary =
      data.agentAssignments.find((a: any) => a.assignmentType === 'primary' || a.isPrimary) ??
      data.agentAssignments[0]
    const agentRef = typeof primary.agent === 'object' ? primary.agent?.id : primary.agent
    data.assignedAgent = agentRef ?? data.assignedAgent
  }
  return data
}

/**
 * Allowed status transitions (spec §5 / §15). Invalid transitions are rejected
 * server-side. Super admins may bypass to support administrative corrections.
 */
const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  draft: ['pending_review', 'approved', 'archived'],
  pending_review: ['approved', 'rejected', 'draft'],
  approved: ['published', 'rejected'],
  published: ['reserved', 'withdrawn', 'sold', 'rented', 'leased', 'archived', 'expired'],
  reserved: ['sold', 'rented', 'leased', 'published', 'withdrawn'],
  sold: ['archived'],
  rented: ['archived', 'leased'],
  leased: ['archived', 'rented'],
  withdrawn: ['draft', 'published'],
  expired: ['draft', 'archived'],
  rejected: ['draft'],
  archived: ['draft'],
}

export const enforceStatusTransition = async ({ data, originalDoc, req }: any) => {
  const next = data.status
  const prev = originalDoc?.status ?? data.status

  // No status change or initial creation: nothing to validate.
  if (!next || next === prev) return data
  // Super admins may perform any transition (administrative override).
  if (req?.user?.role === 'super_admin') return data

  const allowed = ALLOWED_TRANSITIONS[prev] ?? []
  if (!allowed.includes(next)) {
    throw new Error(`Invalid status transition: ${prev} → ${next}`)
  }
  return data
}

/**
 * Invalidate the Next data-cache tags used by the public cached queries
 * (src/lib/cachedQueries.ts: home listings, search filter data, published
 * count). Runs on every property change; a TTL (≤120s) bounds staleness even
 * when this hook cannot run (e.g. seed scripts outside the Next runtime, where
 * revalidateTag is unavailable and the import fails gracefully).
 */
export const revalidatePropertyCaches = async () => {
  try {
    const { revalidateTag } = await import('next/cache')
    // Next 16: the profile sets how long stale content may still be served.
    // 'max' = serve stale while fresh data revalidates in the background.
    revalidateTag('properties', 'max')
  } catch {
    // Not inside a Next request context (scripts/seed CLI) — TTL handles it.
  }
}
