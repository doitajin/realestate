import type { Payload } from 'payload'

import { lastMonths } from '@/lib/chartData'
import { LEAD_STATUSES, PROPERTY_STATUSES, VIEWING_STATUSES } from '@/lib/dashboard'

/**
 * Server-side aggregation for the Payload admin "Insights" view
 * (`/admin/insights`). Everything is counted in the database — no large
 * document fetches — and returns plain serializable objects that are passed
 * straight into the client chart components in
 * `@/components/admin/insights/Charts`.
 */

export type SeriesPoint = { label: string; value: number }

export type TrendPoint = {
  label: string
  properties: number
  enquiries: number
  viewings: number
  users: number
}

export type InsightsData = {
  totals: {
    properties: number
    published: number
    enquiries: number
    viewings: number
    users: number
    agents: number
  }
  propertyStatus: SeriesPoint[]
  propertyPurpose: SeriesPoint[]
  leadStatus: SeriesPoint[]
  viewingStatus: SeriesPoint[]
  userRoles: SeriesPoint[]
  trends: TrendPoint[]
  topLocations: SeriesPoint[]
  topPropertyTypes: SeriesPoint[]
  topDevelopers: SeriesPoint[]
  agentLeads: SeriesPoint[]
  agentViewings: SeriesPoint[]
  /** Non-fatal section failures (e.g. a collection missing) so the UI can say so. */
  warnings: string[]
}

type InsightUser = NonNullable<Parameters<Payload['count']>[0]['user']>

const USER_ROLES = ['super_admin', 'admin', 'agent', 'customer']
const PROPERTY_PURPOSES = ['sale', 'rent', 'lease']

/** How many rows of `properties` we scan to build the relationship rankings. */
const PROPERTY_SCAN_LIMIT = 1000
/** How many buckets each ranking chart shows. */
const TOP_N = 6

function titleCase(value: string) {
  return value.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

/**
 * COUNT(*) per value of a `select` field. Runs one query per value in
 * parallel — cheap indexed counts, and it scales with the number of options
 * (a handful), not with the number of documents.
 */
async function countSeries(
  payload: Payload,
  user: InsightUser,
  collection: 'properties' | 'enquiries' | 'viewing-requests' | 'users',
  field: 'status' | 'purpose' | 'role',
  values: readonly string[],
): Promise<SeriesPoint[]> {
  const counts = await Promise.all(
    values.map((value) =>
      payload
        .count({
          collection,
          where: { [field]: { equals: value } },
          user,
          overrideAccess: false,
        })
        .then((res) => res.totalDocs)
        .catch(() => 0),
    ),
  )
  return values
    .map((label, i) => ({ label, value: counts[i] }))
    .filter((point) => point.value > 0)
    .sort((a, b) => b.value - a.value)
}

async function countWhere(
  payload: Payload,
  user: InsightUser,
  collection: 'properties' | 'enquiries' | 'viewing-requests' | 'users',
  where: Record<string, unknown>,
): Promise<number> {
  return payload
    .count({ collection, where: where as never, user, overrideAccess: false })
    .then((res) => res.totalDocs)
    .catch(() => 0)
}

/** Resolve relationship ids -> display names (one query, `id in (...)`). */
async function resolveNames(
  payload: Payload,
  user: InsightUser,
  collection: 'locations' | 'property-types' | 'developers' | 'users',
  ids: (number | string)[],
): Promise<Map<string, string>> {
  const map = new Map<string, string>()
  if (!ids.length) return map
  try {
    const res = await payload.find({
      collection,
      where: { id: { in: ids as never } },
      limit: Math.min(ids.length, 300),
      depth: 0,
      user,
      overrideAccess: false,
      select: { name: true },
    })
    for (const doc of res.docs as { id: number | string; name?: unknown }[]) {
      const name = typeof doc.name === 'string' ? doc.name : undefined
      map.set(String(doc.id), name && name.trim() ? name : `#${doc.id}`)
    }
  } catch {
    // Names are cosmetic — the charts still render with ids as labels.
  }
  return map
}

/** Tally a relationship (or plain) field on a set of docs, then label it. */
function toSeries(
  tally: Map<string, number>,
  names?: Map<string, string>,
): SeriesPoint[] {
  return Array.from(tally.entries())
    .map(([key, value]) => ({
      label: names?.get(key) ?? (key === 'unknown' ? 'Unassigned' : titleCase(key)),
      value,
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, TOP_N)
}

function relationId(value: unknown): string {
  if (!value) return 'unknown'
  if (typeof value === 'object' && value !== null && 'id' in value) {
    return String((value as { id: number | string }).id)
  }
  return String(value)
}

export async function getAdminInsights(
  payload: Payload,
  user: InsightUser,
  locale = 'en',
): Promise<InsightsData> {
  const warnings: string[] = []

  // ---- Monthly trend buckets (last 6 months) ----
  const months = lastMonths(6, locale)
  const ranges = months.map((m) => {
    const [y, mo] = m.key.split('-').map(Number)
    return {
      label: m.label,
      start: new Date(y, mo - 1, 1).toISOString(),
      end: new Date(y, mo, 1).toISOString(),
    }
  })

  // ---- Totals + status breakdowns + trends (all parallel) ----
  const [totalsResult, propertyStatus, propertyPurpose, leadStatus, viewingStatus, userRoles] =
    await Promise.all([
      Promise.all([
        countWhere(payload, user, 'properties', {}),
        countWhere(payload, user, 'properties', { status: { equals: 'published' } }),
        countWhere(payload, user, 'enquiries', {}),
        countWhere(payload, user, 'viewing-requests', {}),
        countWhere(payload, user, 'users', {}),
        countWhere(payload, user, 'users', { role: { equals: 'agent' } }),
      ]),
      countSeries(payload, user, 'properties', 'status', PROPERTY_STATUSES),
      countSeries(payload, user, 'properties', 'purpose', PROPERTY_PURPOSES),
      countSeries(payload, user, 'enquiries', 'status', LEAD_STATUSES),
      countSeries(payload, user, 'viewing-requests', 'status', VIEWING_STATUSES),
      countSeries(payload, user, 'users', 'role', USER_ROLES),
    ])

  const [properties, published, enquiries, viewings, users, agents] = totalsResult

  // ---- Monthly trends: 4 collections x 6 months, all parallel ----
  const monthly = await Promise.all(
    ranges.map((range) =>
      Promise.all([
        countWhere(payload, user, 'properties', {
          createdAt: {
            greater_than_equal: range.start,
            less_than: range.end,
          },
        }),
        countWhere(payload, user, 'enquiries', {
          createdAt: {
            greater_than_equal: range.start,
            less_than: range.end,
          },
        }),
        countWhere(payload, user, 'viewing-requests', {
          createdAt: {
            greater_than_equal: range.start,
            less_than: range.end,
          },
        }),
        countWhere(payload, user, 'users', {
          createdAt: {
            greater_than_equal: range.start,
            less_than: range.end,
          },
        }),
      ]),
    ),
  )

  const trends: TrendPoint[] = monthly.map(([p, e, v, u], i) => ({
    label: ranges[i].label,
    properties: p,
    enquiries: e,
    viewings: v,
    users: u,
  }))

  // ---- Relationship rankings: one lean scan of `properties` ----
  const locationTally = new Map<string, number>()
  const typeTally = new Map<string, number>()
  const developerTally = new Map<string, number>()

  try {
    const res = await payload.find({
      collection: 'properties',
      limit: PROPERTY_SCAN_LIMIT,
      depth: 0,
      user,
      overrideAccess: false,
      select: { location: true, propertyType: true, developer: true } as never,
    })
    for (const doc of res.docs as Record<string, unknown>[]) {
      const bump = (map: Map<string, number>, value: unknown) => {
        const key = relationId(value)
        map.set(key, (map.get(key) ?? 0) + 1)
      }
      bump(locationTally, doc.location)
      bump(typeTally, doc.propertyType)
      bump(developerTally, doc.developer)
    }
    if (res.totalDocs > PROPERTY_SCAN_LIMIT) {
      warnings.push(
        `Rankings are based on the newest ${PROPERTY_SCAN_LIMIT} of ${res.totalDocs} properties.`,
      )
    }
  } catch {
    warnings.push('Could not load property rankings.')
  }

  const [locationNames, typeNames, developerNames] = await Promise.all([
    resolveNames(payload, user, 'locations', Array.from(locationTally.keys())),
    resolveNames(payload, user, 'property-types', Array.from(typeTally.keys())),
    resolveNames(payload, user, 'developers', Array.from(developerTally.keys())),
  ])

  // ---- Agent performance: leads + viewings per assigned agent ----
  const leadTally = new Map<string, number>()
  const viewingTally = new Map<string, number>()

  const tallyAssigned = async (
    collection: 'enquiries' | 'viewing-requests',
    map: Map<string, number>,
  ) => {
    try {
      let page = 1
      // Cap the scan: this is a ranking chart, not an export.
      while (page <= 10) {
        const res = await payload.find({
          collection,
          limit: 500,
          page,
          depth: 0,
          user,
          overrideAccess: false,
          select: { assignedAgent: true } as never,
        })
        for (const doc of res.docs as Record<string, unknown>[]) {
          const key = relationId(doc.assignedAgent)
          map.set(key, (map.get(key) ?? 0) + 1)
        }
        if (!res.hasNextPage) break
        page += 1
      }
    } catch {
      warnings.push(`Could not load ${collection} per agent.`)
    }
  }

  await Promise.all([
    tallyAssigned('enquiries', leadTally),
    tallyAssigned('viewing-requests', viewingTally),
  ])

  const agentIds = Array.from(new Set([...leadTally.keys(), ...viewingTally.keys()])).filter(
    (id) => id !== 'unknown',
  )
  const agentNames = await resolveNames(payload, user, 'users', agentIds)

  return {
    totals: { properties, published, enquiries, viewings, users, agents },
    propertyStatus,
    propertyPurpose,
    leadStatus,
    viewingStatus,
    userRoles,
    trends,
    topLocations: toSeries(locationTally, locationNames),
    topPropertyTypes: toSeries(typeTally, typeNames),
    topDevelopers: toSeries(developerTally, developerNames),
    agentLeads: toSeries(leadTally, agentNames),
    agentViewings: toSeries(viewingTally, agentNames),
    warnings,
  }
}

/** UI copy for the Insights view — the CMS admin is bilingual (en/ar). */
export const INSIGHT_LABELS = {
  en: {
    title: 'Insights',
    subtitle: 'Operational overview across properties, leads, viewings and users.',
    totalProperties: 'Properties',
    published: 'Published',
    leads: 'Leads',
    viewings: 'Viewings',
    users: 'Users',
    agents: 'Agents',
    propertyStatus: 'Properties by status',
    propertyPurpose: 'Properties by purpose',
    leadStatus: 'Lead pipeline',
    viewingStatus: 'Viewing requests by status',
    userRoles: 'Users by role',
    trends: 'Created per month (last 6 months)',
    topLocations: 'Top locations',
    topPropertyTypes: 'Top property types',
    topDevelopers: 'Top developers',
    agentLeads: 'Leads per agent',
    agentViewings: 'Viewings per agent',
    noData: 'No data yet.',
    properties: 'Properties',
    enquiries: 'Enquiries',
    createdPerMonth: 'Created',
    count: 'Count',
    notAuthorized: 'Insights are available to administrators only.',
    openFullReports: 'Open full reports →',
  },
  ar: {
    title: 'الرؤى التحليلية',
    subtitle: 'نظرة عامة تشغيلية على العقارات والعملاء المحتملين والمعاينات والمستخدمين.',
    totalProperties: 'العقارات',
    published: 'المنشورة',
    leads: 'العملاء المحتملون',
    viewings: 'المعاينات',
    users: 'المستخدمون',
    agents: 'الوكلاء',
    propertyStatus: 'العقارات حسب الحالة',
    propertyPurpose: 'العقارات حسب الغرض',
    leadStatus: 'مسار العملاء المحتملين',
    viewingStatus: 'طلبات المعاينة حسب الحالة',
    userRoles: 'المستخدمون حسب الدور',
    trends: 'المنشأ شهرياً (آخر 6 أشهر)',
    topLocations: 'أهم المواقع',
    topPropertyTypes: 'أهم أنواع العقارات',
    topDevelopers: 'أهم المطورين',
    agentLeads: 'العملاء المحتملون لكل وكيل',
    agentViewings: 'المعاينات لكل وكيل',
    noData: 'لا توجد بيانات بعد.',
    properties: 'العقارات',
    enquiries: 'الاستفسارات',
    createdPerMonth: 'المنشأ',
    count: 'العدد',
    notAuthorized: 'الرؤى التحليلية متاحة للمسؤولين فقط.',
    openFullReports: 'فتح التقارير الكاملة ←',
  },
} as const

export type InsightLabelKey = keyof (typeof INSIGHT_LABELS)['en']
