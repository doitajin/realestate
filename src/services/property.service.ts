import type { Payload } from 'payload'
import type { PublicPropertyDTO, PropertySearchParams, PropertySearchResult } from './property.types'

function getLocalized(value: unknown, locale = 'en'): string {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object') {
    const v = value as Record<string, unknown>
    return (v[locale] as string) ?? (v.en as string) ?? ''
  }
  return ''
}

function mapImage(media: any): { url: string; alt?: string } | null {
  if (!media) return null
  if (Array.isArray(media) && media.length) {
    const m = media[0]
    return { url: m?.url ?? '', alt: m?.alt ?? '' }
  }
  return { url: media?.url ?? '', alt: media?.alt ?? '' }
}

/**
 * Resolve the active global currency from Site Settings (spec §17). The platform
 * uses a single global currency rather than a per-property field.
 */
export async function resolveCurrency(payload: Payload): Promise<string> {
  try {
    const settings = await payload.findGlobal({ slug: 'site-settings' })
    const code = (settings as any)?.defaultCurrencyCode
    return typeof code === 'string' && code ? code : 'OMR'
  } catch {
    return 'OMR'
  }
}

function mapPrimaryMedia(mediaArray: any): { url: string; alt?: string } | null {
  if (!Array.isArray(mediaArray) || !mediaArray.length) return null
  const primary =
    mediaArray.find((m: any) => m?.isPrimary) ?? mediaArray.find((m: any) => m?.mediaType === 'image') ?? mediaArray[0]
  const media = primary?.media ?? primary
  return { url: media?.url ?? '', alt: primary?.altText ?? media?.alt ?? '' }
}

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
    primaryImage: mapPrimaryMedia(doc.propertyMedia) ?? mapImage(doc.mediaLegacy),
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
