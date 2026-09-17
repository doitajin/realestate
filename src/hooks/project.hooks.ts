import { slugify, generateReference, nextReferenceSequence } from '@/lib/format'

export const generateProjectSlug = async ({ data, originalDoc }: any) => {
  if (!data.slug && data.name) {
    const base = typeof data.name === 'string' ? data.name : (data.name as any)?.en
    if (base) data.slug = slugify(base)
  }
  return data
}

export const setProjectReferenceAndDates = async ({ data, originalDoc, req }: any) => {
  if (!originalDoc?.reference && !data.reference) {
    const seq = await nextReferenceSequence(req.payload, 'projects', 'PRJ')
    data.reference = generateReference('PRJ', seq)
  }

  if (data.status === 'active' && !data.publishedAt && originalDoc?.status !== 'active') {
    data.publishedAt = new Date().toISOString()
  }

  return data
}

/**
 * Allowed status transitions for Projects.
 */
const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  draft: ['planning', 'active', 'archived'],
  planning: ['active', 'archived', 'draft'],
  active: ['completed', 'archived', 'planning'],
  completed: ['archived', 'active'],
  archived: ['draft', 'active'],
}

export const enforceProjectStatusTransition = async ({ data, originalDoc, req }: any) => {
  const next = data.status
  const prev = originalDoc?.status ?? data.status

  // No status change or initial creation
  if (!next || next === prev) return data
  // Super admins / admins may perform any transition
  if (req?.user?.role === 'super_admin' || req?.user?.role === 'admin') return data

  const allowed = ALLOWED_TRANSITIONS[prev] ?? []
  if (!allowed.includes(next)) {
    throw new Error(`Invalid project status transition: ${prev} → ${next}`)
  }
  return data
}
