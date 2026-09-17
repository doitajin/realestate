import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { searchProperties, getSearchFilterData, type SearchFilterData } from '@/services/property.service'
import type { PublicPropertyDTO, PropertySearchResult } from '@/services/property.types'
import { toPublicAgent, toPublicProperty } from '@/lib/publicDto'
import { relationshipId } from '@/lib/documentAccess'

/**
 * Data-cache wrappers for the heaviest PUBLIC read paths.
 *
 * Why: the frontend layout authenticates every request (navbar user state), so
 * all pages render per-request. The DB reads behind them don't have to: these
 * wrappers cache pure, public, JSON-safe query results in the Next data cache
 * and are invalidated by tag from the property hooks (see
 * `revalidatePropertyCaches` in src/hooks/property.hooks.ts) or by TTL.
 *
 * Only public data is cached here — never per-user results. Cache keys include
 * the locale because Payload returns localized fields per locale. Arguments to
 * an unstable_cache callback must be serializable, so `payload` is resolved
 * inside each callback instead of being passed in.
 */

const PROPERTY_TTL_SECONDS = 120 // listings change rarely; tags invalidate sooner
const TAXONOMY_TTL_SECONDS = 300 // types/locations: self-heal in ≤5 min without hooks

/** Normalize runtime Dates to the DTO's declared string shape before caching. */
function jsonSafe(result: PropertySearchResult): PropertySearchResult {
  for (const doc of result.docs) {
    const dto = doc as PublicPropertyDTO
    if ((dto.publishedAt as unknown) instanceof Date) {
      dto.publishedAt = (dto.publishedAt as unknown as Date).toISOString()
    }
  }
  return result
}

/**
 * Convert every Date (recursively) to an ISO string. unstable_cache stores
 * plain JSON; without this, a Date that survives into a cached raw Payload doc
 * silently changes shape on cache hit and anything reading it as a Date breaks.
 */
function deepJsonSafe<T>(value: T): T {
  if (value instanceof Date) return value.toISOString() as unknown as T
  if (Array.isArray(value)) return value.map((item) => deepJsonSafe(item)) as unknown as T
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      // RichText/lexical and other non-JSON-safe values are out of scope here —
      // only plain docs from these queries are cached.
      out[key] = deepJsonSafe(val)
    }
    return out as unknown as T
  }
  return value
}

/** Newest published listings for the home page (featured + latest sections). */
export const cachedLatestProperties = (locale: string) =>
  unstable_cache(
    async (): Promise<PropertySearchResult> => {
      try {
        const payload = await getPayload({ config: await config })
        const result = await searchProperties(payload, { sort: 'newest', limit: 18 }, locale)
        return jsonSafe(result)
      } catch {
        return { docs: [], totalDocs: 0, totalPages: 1, page: 1, limit: 18 }
      }
    },
    ['home-properties', locale],
    { tags: ['properties'], revalidate: PROPERTY_TTL_SECONDS },
  )()

/** Search-page filter metadata (types, locations, dynamic option lists). */
export const cachedSearchFilterData = (locale: string) =>
  unstable_cache(
    async (): Promise<SearchFilterData | null> => {
      try {
        const payload = await getPayload({ config: await config })
        return await getSearchFilterData(payload, locale)
      } catch {
        return null
      }
    },
    ['search-filter-data', locale],
    { tags: ['properties', 'locations', 'property-types'], revalidate: TAXONOMY_TTL_SECONDS },
  )()

/** Total published-listing count for the "Why us" band. */
export const cachedPublishedCount = () =>
  unstable_cache(
    async (): Promise<number> => {
      try {
        const payload = await getPayload({ config: await config })
        const r = await payload.count({
          collection: 'properties',
          where: { status: { equals: 'published' } },
        })
        return r.totalDocs
      } catch {
        return 0
      }
    },
    ['published-count'],
    { tags: ['properties'], revalidate: PROPERTY_TTL_SECONDS },
  )()

export type HomeLocation = {
  id: number
  name: unknown
  slug: string
  type: string
  image: { url: string; alt?: string } | null
}

/** Active browse locations for the home "browse by location" strip. */
export const cachedHomeLocations = (locale: string) =>
  unstable_cache(
    async (): Promise<HomeLocation[]> => {
      try {
        const payload = await getPayload({ config: await config })
        const res = await payload.find({
          collection: 'locations',
          where: {
            isActive: { equals: true },
            type: { in: ['area', 'city', 'neighborhood', 'governorate'] },
          },
          limit: 8,
          depth: 1,
          sort: 'sortOrder',
          locale: locale as any,
          select: { id: true, name: true, slug: true, type: true, image: true },
        })
        return res.docs.map((loc: any) => ({
          id: loc.id,
          name: loc.name,
          slug: loc.slug,
          type: loc.type,
          image:
            loc.image && typeof loc.image === 'object'
              ? { url: loc.image.url ?? '', alt: loc.image.alt ?? undefined }
              : null,
        }))
      } catch {
        return []
      }
    },
    ['home-locations', locale],
    { tags: ['locations'], revalidate: TAXONOMY_TTL_SECONDS },
  )()

// ─────────────────────────────────────────────────────────────
// Detail pages (property / project / developer / location)
// ─────────────────────────────────────────────────────────────

/**
 * Anonymous public DTO for /properties/[slug]. Authenticated viewers get a
 * per-request overlay (role-scoped property documents) resolved by the page —
 * everything else here is the exact anonymous path, cached.
 */
export type PublicPropertyDetail = ReturnType<typeof toPublicProperty>

export const cachedPropertyDetail = (slug: string, locale: string) =>
  unstable_cache(
    async (): Promise<PublicPropertyDetail | null> => {
      try {
        const payload = await getPayload({ config: await config })
        const { docs } = await payload.find({
          collection: 'properties',
          where: {
            and: [
              { slug: { equals: slug } },
              { status: { equals: 'published' } },
              { visibility: { equals: 'public' } },
            ],
          },
          limit: 1,
          depth: 2,
          locale: locale as any,
          overrideAccess: false,
        })
        const property = docs[0]
        if (!property) return null
        const dto = toPublicProperty(property, undefined)
        const agentId = relationshipId(property.assignedAgent)
        if (agentId !== null) {
          const agents = await payload.find({
            collection: 'agents',
            where: { user: { equals: agentId } },
            limit: 1,
            depth: 1,
            locale: locale as any,
            overrideAccess: false,
          })
          dto.assignedAgent = toPublicAgent(agents.docs[0])
        }
        return deepJsonSafe(dto) as unknown as PublicPropertyDetail
      } catch {
        return null
      }
    },
    ['property-detail', slug, locale],
    { tags: ['properties'], revalidate: PROPERTY_TTL_SECONDS },
  )()

export const cachedProjectDetail = (slug: string, locale: string) =>
  unstable_cache(
    async (): Promise<Record<string, any> | null> => {
      try {
        const payload = await getPayload({ config: await config })
        const { docs } = await payload.find({
          collection: 'projects',
          where: { slug: { equals: slug }, status: { equals: 'active' } },
          limit: 1,
          depth: 2,
          locale: locale as any,
        })
        return docs[0] ? deepJsonSafe(docs[0]) : null
      } catch {
        return null
      }
    },
    ['project-detail', slug, locale],
    { tags: ['projects'], revalidate: TAXONOMY_TTL_SECONDS },
  )()

export const cachedDeveloperBySlug = (slug: string, locale: string) =>
  unstable_cache(
    async (): Promise<Record<string, any> | null> => {
      try {
        const payload = await getPayload({ config: await config })
        const { docs } = await payload.find({
          collection: 'developers',
          where: { slug: { equals: slug } },
          limit: 1,
          depth: 1,
          locale: locale as any,
        })
        return docs[0] ? deepJsonSafe(docs[0]) : null
      } catch {
        return null
      }
    },
    ['developer-detail', slug, locale],
    { tags: ['developers'], revalidate: TAXONOMY_TTL_SECONDS },
  )()

export const cachedDeveloperProjects = (developerId: number, locale: string) =>
  unstable_cache(
    async (): Promise<Record<string, any>[]> => {
      try {
        const payload = await getPayload({ config: await config })
        const { docs } = await payload.find({
          collection: 'projects',
          where: { developer: { equals: developerId }, status: { equals: 'active' } },
          limit: 50,
          depth: 1,
          locale: locale as any,
        })
        return deepJsonSafe(docs)
      } catch {
        return []
      }
    },
    ['developer-projects', String(developerId), locale],
    { tags: ['projects'], revalidate: TAXONOMY_TTL_SECONDS },
  )()

export const cachedLocationBySlug = (slug: string, locale: string) =>
  unstable_cache(
    async (): Promise<Record<string, any> | null> => {
      try {
        const payload = await getPayload({ config: await config })
        const { docs } = await payload.find({
          collection: 'locations',
          where: { slug: { equals: slug }, isActive: { equals: true } },
          limit: 1,
          depth: 2,
          locale: locale as any,
        })
        return docs[0] ? deepJsonSafe(docs[0]) : null
      } catch {
        return null
      }
    },
    ['location-detail', slug, locale],
    { tags: ['locations'], revalidate: TAXONOMY_TTL_SECONDS },
  )()

export const cachedChildLocations = (locationId: number, locale: string) =>
  unstable_cache(
    async (): Promise<Record<string, any>[]> => {
      try {
        const payload = await getPayload({ config: await config })
        const { docs } = await payload.find({
          collection: 'locations',
          where: { parent: { equals: locationId }, isActive: { equals: true } },
          sort: 'sortOrder',
          limit: 100,
          depth: 0,
          locale: locale as any,
        })
        return deepJsonSafe(docs)
      } catch {
        return []
      }
    },
    ['location-children', String(locationId), locale],
    { tags: ['locations'], revalidate: TAXONOMY_TTL_SECONDS },
  )()

/** Newest published listings inside a location (capped 12, mirrors the page). */
export const cachedLocationProperties = (locationId: number, locale: string) =>
  unstable_cache(
    async (): Promise<PropertySearchResult> => {
      try {
        const payload = await getPayload({ config: await config })
        const result = await searchProperties(
          payload,
          { location: String(locationId), sort: 'newest', limit: 12 },
          locale,
        )
        return jsonSafe(result)
      } catch {
        return { docs: [], totalDocs: 0, totalPages: 1, page: 1, limit: 12 }
      }
    },
    ['location-properties', String(locationId), locale],
    { tags: ['properties'], revalidate: PROPERTY_TTL_SECONDS },
  )()

// ─────────────────────────────────────────────────────────────
// Listing pages (projects / developers / locations / agents)
// ─────────────────────────────────────────────────────────────

const PAGE_SIZE = 12

export const cachedProjectsList = (locale: string, page: number) =>
  unstable_cache(
    async (): Promise<Record<string, any>> => {
      try {
        const payload = await getPayload({ config: await config })
        return await payload.find({
          collection: 'projects',
          where: { status: { equals: 'active' } },
          sort: '-featured,-publishedAt',
          limit: PAGE_SIZE,
          page,
          depth: 1,
          locale: locale as any,
        })
      } catch {
        return { docs: [], totalPages: 0, page: 1, totalDocs: 0 }
      }
    },
    ['projects-list', locale, String(page)],
    { tags: ['projects'], revalidate: TAXONOMY_TTL_SECONDS },
  )()

export const cachedDevelopersList = (locale: string, page: number) =>
  unstable_cache(
    async (): Promise<Record<string, any>> => {
      try {
        const payload = await getPayload({ config: await config })
        return await payload.find({
          collection: 'developers',
          limit: PAGE_SIZE,
          page,
          depth: 1,
          locale: locale as any,
        })
      } catch {
        return { docs: [], totalPages: 0, page: 1, totalDocs: 0 }
      }
    },
    ['developers-list', locale, String(page)],
    { tags: ['developers'], revalidate: TAXONOMY_TTL_SECONDS },
  )()

/** All active locations for the grouped browse page (capped 200, mirrors it). */
export const cachedAllActiveLocations = (locale: string) =>
  unstable_cache(
    async (): Promise<Record<string, any>[]> => {
      try {
        const payload = await getPayload({ config: await config })
        const { docs } = await payload.find({
          collection: 'locations',
          where: { isActive: { equals: true } },
          sort: 'sortOrder',
          limit: 200,
          depth: 0,
          locale: locale as any,
        })
        return deepJsonSafe(docs)
      } catch {
        return []
      }
    },
    ['locations-all', locale],
    { tags: ['locations'], revalidate: TAXONOMY_TTL_SECONDS },
  )()

/** Location ids of published listings — powers the per-location counts. */
export const cachedPublishedLocationIds = () =>
  unstable_cache(
    async (): Promise<Record<string, number>> => {
      try {
        const payload = await getPayload({ config: await config })
        const { docs } = await payload.find({
          collection: 'properties',
          where: { status: { equals: 'published' }, visibility: { equals: 'public' } },
          limit: 500,
          depth: 0,
          select: { location: true },
        })
        const counts: Record<string, number> = {}
        for (const prop of docs as any[]) {
          if (!prop.location) continue
          const key = String(prop.location.id ?? prop.location)
          counts[key] = (counts[key] ?? 0) + 1
        }
        return counts
      } catch {
        return {}
      }
    },
    ['published-location-counts'],
    { tags: ['properties'], revalidate: PROPERTY_TTL_SECONDS },
  )()

/** Project ids per developer — powers the counts on /developers. */
export const cachedActiveProjectDeveloperIds = (locale: string) =>
  unstable_cache(
    async (): Promise<Record<string, number>> => {
      try {
        const payload = await getPayload({ config: await config })
        const { docs } = await payload.find({
          collection: 'projects',
          where: { status: { equals: 'active' } },
          limit: 500,
          depth: 0,
          locale: locale as any,
          select: { developer: true },
        })
        const counts: Record<string, number> = {}
        for (const proj of docs as any[]) {
          if (!proj.developer) continue
          const key = String(proj.developer.id ?? proj.developer)
          counts[key] = (counts[key] ?? 0) + 1
        }
        return counts
      } catch {
        return {}
      }
    },
    ['developer-project-counts', locale],
    { tags: ['projects'], revalidate: PROPERTY_TTL_SECONDS },
  )()

export const cachedAgentsList = (locale: string, page: number) =>
  unstable_cache(
    async (): Promise<Record<string, any>> => {
      try {
        const payload = await getPayload({ config: await config })
        return await payload.find({
          collection: 'users',
          where: { role: { equals: 'agent' }, status: { equals: 'active' } },
          limit: PAGE_SIZE,
          page,
          depth: 1,
          locale: locale as any,
          overrideAccess: true,
        })
      } catch {
        return { docs: [], totalPages: 0, page: 1, totalDocs: 0 }
      }
    },
    ['agents-list', locale, String(page)],
    { tags: ['agents'], revalidate: TAXONOMY_TTL_SECONDS },
  )()
