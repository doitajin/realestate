import { cache } from 'react'
import { unstable_cache } from 'next/cache'
import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import type { PublicPropertyDTO, PropertySearchParams, PropertySearchResult } from './property.types'

function getLocalized(value: unknown, locale = 'en'): string {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object') {
    const v = value as Record<string, unknown>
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

const fetchCurrency = unstable_cache(
  async (): Promise<string> => {
    try {
      const payload = await getPayload({ config: await config })
      const settings = await payload.findGlobal({ slug: 'site-settings' })
      const code = (settings as any)?.defaultCurrencyCode
      return typeof code === 'string' && code ? code : 'OMR'
    } catch {
      return 'OMR'
    }
  },
  ['site-currency-global'],
  {
    revalidate: 300,
    tags: ['site-settings'],
  },
)

/**
 * Resolve the active global currency from Site Settings (spec §17). The platform
 * uses a single global currency rather than a per-property field. Cached and deduplicated.
 */
export const resolveCurrency = cache(async (_payload?: Payload): Promise<string> => {
  return fetchCurrency()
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
          name:
            typeof doc.assignedAgent.name === 'string'
              ? doc.assignedAgent.name
              : (doc.assignedAgent.name as any)?.en ?? '',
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

/**
 * Search published properties using indexed Payload queries.
 * Public endpoint — only returns public, published listings.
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

  const sort = SORT_MAP[params.sort ?? 'newest'] ?? SORT_MAP.newest
  const page = params.page && params.page > 0 ? params.page : 1
  const limit = params.limit && params.limit > 0 ? Math.min(params.limit, 50) : 12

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

const fetchSearchFilterData = unstable_cache(
  async (_locale = 'en'): Promise<SearchFilterData> => {
    const payload = await getPayload({ config: await config })
    const [typesRes, locationsRes, propertiesRes] = await Promise.all([
      payload
        .find({
          collection: 'property-types',
          where: { enabled: { equals: true } },
          depth: 0,
          limit: 100,
          sort: 'sortOrder',
        })
        .catch(() => ({ docs: [] as any[] })),
      payload
        .find({
          collection: 'locations',
          where: { isActive: { equals: true } },
          depth: 0,
          limit: 100,
          sort: 'sortOrder',
        })
        .catch(() => ({ docs: [] as any[] })),
      payload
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

    const PURPOSE_LABELS: Record<string, string> = {
      sale: 'For Sale',
      rent: 'For Rent',
      lease: 'For Lease',
    }

    const allPurposeKeys = Array.from(
      new Set(['sale', 'rent', 'lease', ...Array.from(purposeSet)]),
    )

    const purposeOptions: SearchFilterOption[] = allPurposeKeys.map((p) => ({
      value: p,
      label: PURPOSE_LABELS[p] ?? p.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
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
      { value: '', label: 'Any' },
      ...bedroomNumbers.map((b) => ({
        value: String(b),
        label: `${b}+`,
      })),
    ]

    // 3. Dynamically compute furnishing categories
    const FURNISHING_LABELS: Record<string, string> = {
      unfurnished: 'Unfurnished',
      semi_furnished: 'Semi Furnished',
      fully_furnished: 'Fully Furnished',
    }

    const allFurnishKeys = Array.from(
      new Set(['unfurnished', 'semi_furnished', 'fully_furnished', ...Array.from(furnishSet)]),
    )

    const furnishingOptions: SearchFilterOption[] = [
      { value: '', label: 'Any Furnishing' },
      ...allFurnishKeys.map((f) => ({
        value: f,
        label: FURNISHING_LABELS[f] ?? f.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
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
  ['search-filter-data-global'],
  {
    revalidate: 120, // 2 minutes
    tags: ['search-filter-data', 'properties', 'locations', 'property-types'],
  },
)

/**
 * Dynamically extract available search filter metadata including
 * active locations, property types, listing purposes, available bedroom increments, and furnishing categories.
 * Cached cross-request and deduplicated per-request.
 */
export const getSearchFilterData = cache(
  async (_payload?: Payload, locale = 'en'): Promise<SearchFilterData> => {
    return fetchSearchFilterData(locale)
  },
)

