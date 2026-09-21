import { cache } from 'react'
import { getPayload, type Payload } from 'payload'
import { getTranslations } from 'next-intl/server'
import config from '@/payload.config'
import { parseLocalizedJson, localizedText } from '@/i18n/localized'
import type { PublicPropertyDTO, PropertySearchParams, PropertySearchResult } from './property.types'

function getLocalized(value: unknown, locale = 'en'): string {
  const resolved = typeof value === 'string' ? (parseLocalizedJson(value) ?? value) : value
  if (typeof resolved === 'string') return resolved
  if (resolved && typeof resolved === 'object') {
    const v = resolved as Record<string, unknown>
    return (v[locale] as string) ?? (v.en as string) ?? ''
  }
  return ''
}

function mapPrimaryMedia(mediaArray: any): { url: string; alt?: string } | null {
  if (!Array.isArray(mediaArray) || !mediaArray.length) return null
  const primary = mediaArray.find((m: any) => m?.isPrimary) ?? mediaArray[0]
  const media = primary?.media ?? primary
  return { url: media?.url ?? '', alt: primary?.altText ?? media?.alt ?? '' }
}

/**
 * Resolve the active global currency from Site Settings (spec §17). The platform
 * uses a single global currency rather than a per-property field.
 */
export const resolveCurrency = cache(async (payload?: Payload): Promise<string> => {
  try {
    const p = payload ?? (await getPayload({ config: await config }))
    const settings = await p.findGlobal({ slug: 'site-settings' })
    const code = (settings as any)?.defaultCurrencyCode
    return typeof code === 'string' && code ? code : 'OMR'
  } catch {
    return 'OMR'
  }
})

/**
 * Transform a raw Payload property document into a public-safe DTO.
 * Never includes internalNotes, private coordinates, owner data, etc.
 */
export function toPublicProperty(doc: any, locale = 'en', currency = 'OMR'): PublicPropertyDTO {
  return {
    id: doc.id,
    reference: doc.reference,
    title: getLocalized(doc.title, locale),
    slug: doc.slug,
    shortDescription: doc.shortDescription ? getLocalized(doc.shortDescription, locale) : undefined,
    purpose: doc.purpose,
    propertyType: doc.propertyType
      ? {
          id: doc.propertyType.id,
          name: getLocalized(doc.propertyType.name, locale),
          slug: doc.propertyType.slug,
        }
      : null,
    status: doc.status,
    price: doc.price,
    currency: doc.currency ?? currency,
    pricePeriod: doc.pricePeriod,
    bedrooms: doc.bedrooms ?? undefined,
    bathrooms: doc.bathrooms ?? undefined,
    area: doc.area ?? undefined,
    location: doc.location
      ? {
          id: doc.location.id,
          name: getLocalized(doc.location.name, locale),
          slug: doc.location.slug,
        }
      : null,
    primaryImage: mapPrimaryMedia(doc.propertyMedia),
    agent: doc.assignedAgent
      ? {
          id: doc.assignedAgent.id,
          name: localizedText(doc.assignedAgent.name),
          slug: (doc.assignedAgent as any).slug,
        }
      : null,
    featured: Boolean(doc.featured),
    publishedAt: doc.publishedAt ?? undefined,
  }
}

const SORT_MAP: Record<string, Record<string, 'asc' | 'desc'>> = {
  'price-asc': { price: 'asc' },
  'price-desc': { price: 'desc' },
  'area-asc': { area: 'asc' },
  'area-desc': { area: 'desc' },
  newest: { publishedAt: 'desc' },
  relevance: { featured: 'desc' },
}

const EARTH_RADIUS_M = 6371000

/** Great-circle distance in metres between two decimal-degree coordinates (Haversine). */
function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(a)))
}

/**
 * Search published properties using indexed Payload queries.
 * Public endpoint — only returns public, published listings.
 *
 * Geo/radius search: when `lat` & `lng` are supplied, results are narrowed to a
 * bounding box on the stored `latitude`/`longitude` columns, then refined in JS to
 * the exact radius (Haversine) and — if `sort: 'distance'` — ordered by true distance.
 * This keeps the MVP PostGIS-free; see docs/09-search-module.md §1990 for the SQL path.
 */
export async function searchProperties(
  payload: Payload,
  params: PropertySearchParams,
  locale = 'en',
): Promise<PropertySearchResult> {
  const where: Record<string, any> = {
    status: { equals: 'published' },
    visibility: { equals: 'public' },
  }

  if (params.purpose) where.purpose = { equals: params.purpose }
  if (params.propertyType) where.propertyType = { equals: params.propertyType }
  if (params.location) where.location = { equals: params.location }
  if (params.project) where.project = { equals: params.project }
  if (params.developer) where.developer = { equals: params.developer }
  if (params.assignedAgent) where.assignedAgent = { equals: params.assignedAgent }
  if (params.bedrooms) where.bedrooms = { greater_than_equal: params.bedrooms }
  if (params.bathrooms) where.bathrooms = { greater_than_equal: params.bathrooms }
  if (params.furnished) where.furnishing = { equals: params.furnished }
  if (params.minArea) where.area = { ...(where.area ?? {}), greater_than_equal: params.minArea }
  if (params.minPrice || params.maxPrice) {
    where.price = {}
    if (params.minPrice) where.price.greater_than_equal = params.minPrice
    if (params.maxPrice) where.price.less_than_equal = params.maxPrice
  }
  if (params.amenities && params.amenities.length) {
    where.amenities = { in: params.amenities }
  }

  const isDistanceSort = params.sort === 'distance' || params.sort === 'distance-asc'
  const sortKey = (params.sort && SORT_MAP[params.sort]) ? params.sort : 'newest'
  const sort = SORT_MAP[sortKey]
  const page = params.page && params.page > 0 ? params.page : 1
  const limit = params.limit && params.limit > 0 ? Math.min(params.limit, 50) : 12

  // ---- Geo / radius search ----
  const hasGeo = typeof params.lat === 'number' && typeof params.lng === 'number'
  if (hasGeo) {
    const radiusM =
      typeof params.radius === 'number' && params.radius > 0 ? params.radius : 5000
    // Bounding box (pre-filter in DB, then refine with exact Haversine in JS).
    const dLat = radiusM / 111320
    const dLng = radiusM / (111320 * Math.cos((params.lat! * Math.PI) / 180) || 1)
    where.latitude = {
      greater_than_equal: params.lat! - dLat,
      less_than_equal: params.lat! + dLat,
    }
    where.longitude = {
      greater_than_equal: params.lng! - dLng,
      less_than_equal: params.lng! + dLng,
    }

    const result = await payload.find({
      collection: 'properties',
      where,
      // Distance sort is computed in JS; use a stable fallback order for the DB query.
      sort: Object.entries(isDistanceSort ? SORT_MAP.newest : sort)
        .map(([k, v]) => `${v === 'desc' ? '-' : ''}${k}`)
        .join(','),
      // Fetch the whole bounding box, then filter/sort/paginate in JS for accuracy.
      pagination: false,
      limit: 0,
      locale: locale as any,
      depth: 1,
      // latitude/longitude are needed only to compute distance server-side (never exposed).
      select: {
        id: true,
        reference: true,
        title: true,
        slug: true,
        shortDescription: true,
        purpose: true,
        propertyType: true,
        status: true,
        price: true,
        currency: true,
        pricePeriod: true,
        bedrooms: true,
        bathrooms: true,
        area: true,
        location: true,
        propertyMedia: true,
        assignedAgent: true,
        featured: true,
        publishedAt: true,
        latitude: true,
        longitude: true,
      },
    })

    const currency = await resolveCurrency(payload)
    const enriched = result.docs
      .map((doc: any) => {
        const lat = typeof doc.latitude === 'number' ? doc.latitude : null
        const lng = typeof doc.longitude === 'number' ? doc.longitude : null
        const distance = lat != null && lng != null
          ? haversineMeters(params.lat!, params.lng!, lat, lng)
          : Infinity
        return { doc, distance }
      })
      .filter((x) => x.distance <= radiusM)

    if (isDistanceSort) {
      enriched.sort((a, b) => a.distance - b.distance)
    }

    const totalDocs = enriched.length
    const totalPages = Math.max(1, Math.ceil(totalDocs / limit))
    const start = (page - 1) * limit
    const pageDocs = enriched.slice(start, start + limit)

    return {
      docs: pageDocs.map((x) => {
        const dto = toPublicProperty(x.doc, locale, currency)
        dto.distance = x.distance === Infinity ? undefined : Math.round(x.distance)
        return dto
      }),
      totalDocs,
      totalPages,
      page,
      limit,
    }
  }

  const result = await payload.find({
    collection: 'properties',
    where,
    sort: Object.entries(sort)
      .map(([k, v]) => `${v === 'desc' ? '-' : ''}${k}`)
      .join(','),
    page,
    limit,
    locale: locale as any,
    depth: 1,
    // Only fetch fields needed by toPublicProperty — avoids fetching
    // heavy richtext, documents, videos, floor plans, etc.
    select: {
      id: true,
      reference: true,
      title: true,
      slug: true,
      shortDescription: true,
      purpose: true,
      propertyType: true,
      status: true,
      price: true,
      currency: true,
      pricePeriod: true,
      bedrooms: true,
      bathrooms: true,
      area: true,
      location: true,
      propertyMedia: true,
      assignedAgent: true,
      featured: true,
      publishedAt: true,
    },
  })

  const currency = await resolveCurrency(payload)

  return {
    docs: result.docs.map((d) => toPublicProperty(d, locale, currency)),
    totalDocs: result.totalDocs,
    totalPages: result.totalPages,
    page: result.page ?? page,
    limit,
  }
}

export interface SearchFilterOption {
  value: string
  label: string
}

export interface SearchFilterData {
  types: any[]
  locations: any[]
  purposeOptions: SearchFilterOption[]
  bedroomOptions: SearchFilterOption[]
  furnishingOptions: SearchFilterOption[]
}

/**
 * Dynamically extract available search filter metadata including
 * active locations, property types, listing purposes, available bedroom increments, and furnishing categories.
 * Deduplicated per-request via React cache().
 */
export const getSearchFilterData = cache(
  async (payload?: Payload, locale = 'en'): Promise<SearchFilterData> => {
    const p = payload ?? (await getPayload({ config: await config }))
    const [tProps, tFurn] = await Promise.all([
      getTranslations('properties'),
      getTranslations('furnished'),
    ])
    const [typesRes, locationsRes, propertiesRes] = await Promise.all([
      p
        .find({
          collection: 'property-types',
          where: { enabled: { equals: true } },
          depth: 0,
          limit: 100,
          sort: 'sortOrder',
        })
        .catch(() => ({ docs: [] as any[] })),
      p
        .find({
          collection: 'locations',
          where: { isActive: { equals: true } },
          depth: 0,
          limit: 100,
          sort: 'sortOrder',
        })
        .catch(() => ({ docs: [] as any[] })),
      p
        .find({
          collection: 'properties',
          where: { status: { equals: 'published' } },
          depth: 0,
          limit: 200,
          select: { bedrooms: true, furnishing: true, purpose: true },
        })
        .catch(() => ({ docs: [] as any[] })),
    ])

    // 1. Dynamically compute purpose options (e.g. For Sale, For Rent, For Lease)
    const purposeSet = new Set<string>()
    const bedSet = new Set<number>()
    const furnishSet = new Set<string>()

    for (const doc of propertiesRes.docs) {
      if (typeof doc.purpose === 'string' && doc.purpose.trim()) {
        purposeSet.add(doc.purpose.trim())
      }
      if (typeof doc.bedrooms === 'number' && doc.bedrooms > 0) {
        bedSet.add(doc.bedrooms)
      }
      if (typeof doc.furnishing === 'string' && doc.furnishing.trim()) {
        furnishSet.add(doc.furnishing.trim())
      }
    }

    const allPurposeKeys = Array.from(
      new Set(['sale', 'rent', ...Array.from(purposeSet)]),
    )

    const purposeOptions: SearchFilterOption[] = allPurposeKeys.map((p) => ({
      value: p,
      label:
        p === 'sale'
          ? tProps('forSale')
          : p === 'rent'
            ? tProps('forRent')
            : p === 'lease'
              ? tProps('forLease')
              : p.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    }))

    // 2. Dynamically compute bedroom increments from active listings
    const maxBedrooms = Math.max(5, ...Array.from(bedSet))
    const bedroomNumbers = Array.from(
      new Set([
        ...Array.from(bedSet),
        ...Array.from({ length: maxBedrooms }, (_, i) => i + 1),
      ]),
    ).sort((a, b) => a - b)

    const bedroomOptions: SearchFilterOption[] = [
      { value: '', label: tProps('anyBeds') },
      ...bedroomNumbers.map((b) => ({
        value: String(b),
        label: `${b}+`,
      })),
    ]

    // 3. Dynamically compute furnishing categories
    const allFurnishKeys = Array.from(
      new Set(['unfurnished', 'semi_furnished', 'fully_furnished', ...Array.from(furnishSet)]),
    )

    const furnishingOptions: SearchFilterOption[] = [
      { value: '', label: tFurn('any') },
      ...allFurnishKeys.map((f) => ({
        value: f,
        label:
          f === 'unfurnished'
            ? tFurn('no')
            : f === 'semi_furnished'
              ? tFurn('partial')
              : f === 'fully_furnished'
                ? tFurn('yes')
                : f.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      })),
    ]

    return {
      types: typesRes.docs,
      locations: locationsRes.docs,
      purposeOptions,
      bedroomOptions,
      furnishingOptions,
    }
  },
)

