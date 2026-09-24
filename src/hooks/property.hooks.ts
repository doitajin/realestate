import { pickLocalized } from '@/i18n/localized'
import { slugifyLocale, generateReference, nextReferenceSequence } from '@/lib/format'
import { writeAudit } from '@/lib/audit'

/**
 * Slug generation for the locale being written.
 *
 * `slug` is localized, so this hook runs once per locale write and must produce
 * a slug *in that locale* — an Arabic title under `locale: 'ar'` has to yield an
 * Arabic slug, or the Arabic page falls back to a Latin URL. The ASCII-only
 * `slugify` returns `''` for Arabic text, which is why `slugifyLocale` exists.
 *
 * `pickLocalized` handles all three shapes a localized field arrives in — a
 * plain string, a `{ en, ar }` map, and the stringified map Payload's local API
 * produces when an object is written to a localized field. The `en` fallback is
 * deliberate: an untranslated title is a better slug source than none, and
 * `slugifyLocale` keeps Latin characters under `ar`, so the result is still a
 * usable URL.
 *
 * An explicit slug is never overwritten — that is what stops an edit to a title
 * from silently changing a live URL.
 */
export const generatePropertySlug = async ({ data, req }: any) => {
  if (data.slug) return data
  const locale: string = req?.locale ?? 'en'
  const base = pickLocalized(data.title, locale) || pickLocalized(data.title, 'en')
  if (base) data.slug = slugifyLocale(base, locale)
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
    const seq = await nextReferenceSequence(req.payload, 'properties', 'PROP')
    data.reference = generateReference('PROP', seq)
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

/**
 * On create, default `assignedAgent` to the authenticated user when the field
 * was left empty — i.e. an agent listing their own property.
 */
export const defaultAssignedAgent = async ({ req, data, operation }: any) => {
  if (operation === 'create' && req.user && data.assignedAgent === undefined) {
    data.assignedAgent = req.user.id
  }
  return data
}

/**
 * Audit trail for status and price changes. Only `update` is inspected: a create
 * has no previous value to diff against, so there is nothing to record.
 */
export const writePropertyAudit = async ({ doc, previousDoc, req, operation }: any) => {
  if (operation === 'update') {
    if (previousDoc?.status !== doc.status) {
      if (doc.status === 'published') {
        await writeAudit(req.payload, {
          actor: req.user,
          action: 'property_published',
          resource: 'properties',
          resourceId: doc.id,
          oldValue: { status: previousDoc?.status },
          newValue: { status: doc.status },
          req,
        })
      } else if (doc.status === 'archived') {
        await writeAudit(req.payload, {
          actor: req.user,
          action: 'property_archived',
          resource: 'properties',
          resourceId: doc.id,
          oldValue: { status: previousDoc?.status },
          newValue: { status: doc.status },
          req,
        })
      }
    }
    if (previousDoc?.price !== doc.price) {
      await writeAudit(req.payload, {
        actor: req.user,
        action: 'price_changed',
        resource: 'properties',
        resourceId: doc.id,
        oldValue: { price: previousDoc?.price },
        newValue: { price: doc.price },
        req,
      })
    }
  }
  return doc
}
