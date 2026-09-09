import type { Payload, Where } from 'payload'

export const ACTIVE_FOLLOW_UP_STATUSES = ['pending', 'in_progress', 'overdue']
export const ACTIVE_VIEWING_STATUSES = ['requested', 'pending_confirmation', 'confirmed', 'rescheduled']

export const VIEWING_STATUS_TRANSITIONS: Record<string, string[]> = {
  requested: ['pending_confirmation', 'cancelled', 'confirmed'],
  pending_confirmation: ['confirmed', 'cancelled'],
  confirmed: ['cancelled', 'completed', 'no_show', 'rescheduled'],
  rescheduled: ['confirmed', 'cancelled', 'completed', 'no_show'],
  completed: [],
  cancelled: [],
  no_show: [],
}
export const PROPERTY_STATUSES = ['draft', 'pending_review', 'approved', 'published', 'reserved', 'sold', 'rented', 'leased', 'withdrawn', 'expired', 'rejected', 'archived']
export const LEAD_STATUSES = ['new', 'contacted', 'qualified', 'viewing_requested', 'viewing_scheduled', 'negotiating', 'converted', 'lost']
export const VIEWING_STATUSES = [...ACTIVE_VIEWING_STATUSES, 'cancelled', 'completed', 'no_show']

export type DashboardSearchParams = Record<string, string | string[] | undefined>

export function dashboardPage(value: string | string[] | undefined): number {
  const page = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : 1
  return Number.isSafeInteger(page) && page > 0 ? page : 1
}

export function dashboardDay(now = new Date()) {
  const today = new Date(now)
  today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)
  return { today: today.toISOString(), tomorrow: tomorrow.toISOString() }
}

export function followUpBuckets(now = new Date()): Record<'overdue' | 'today' | 'upcoming' | 'done', Where> {
  const { today, tomorrow } = dashboardDay(now)
  const active = { status: { in: ACTIVE_FOLLOW_UP_STATUSES } }
  return {
    overdue: { and: [active, { dueDate: { less_than: today } }] },
    today: { and: [active, { dueDate: { greater_than_equal: today, less_than: tomorrow } }] },
    upcoming: { and: [active, { dueDate: { greater_than_equal: tomorrow } }] },
    done: { status: { in: ['completed', 'cancelled'] } },
  }
}

// Counts run in the database; only the small chart series is loaded into memory.
export async function dashboardStatusCounts(
  payload: Payload,
  collection: 'properties' | 'enquiries' | 'viewing-requests',
  where: Where,
  statuses: string[],
  user: NonNullable<Parameters<Payload['count']>[0]['user']>,
) {
  const [total, ...counts] = await Promise.all([
    payload.count({ collection, where, user, overrideAccess: false }),
    ...statuses.map((status) => payload.count({
      collection, where: { and: [where, { status: { equals: status } }] }, user, overrideAccess: false,
    })),
  ])
  const series = statuses.map((label, i) => ({ label, value: counts[i].totalDocs }))
  const unknown = total.totalDocs - series.reduce((sum, item) => sum + item.value, 0)
  if (unknown > 0) series.push({ label: 'unknown', value: unknown })
  return { totalDocs: total.totalDocs, series: series.filter((item) => item.value > 0).sort((a, b) => b.value - a.value) }
}

export function propertyReviewActions(status: string): ('approve' | 'publish' | 'reject')[] {
  if (status === 'pending_review') return ['approve', 'publish', 'reject']
  if (status === 'approved') return ['publish', 'reject']
  return []
}
