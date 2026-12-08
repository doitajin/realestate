import { canReadDocument } from './documentAccess'
import { parseLocalizedJson } from '@/i18n/localized'

type RecordData = Record<string, any>

// Scalars and explicitly named localized strings only; never copy a populated
// relationship or arbitrary JSON through an otherwise harmless field name.
export function publicFields<const Keys extends readonly string[]>(
  source: RecordData | null | undefined,
  keys: Keys,
): Partial<Record<Keys[number], any>> {
  const result: RecordData = {}
  for (const key of keys) {
    const value = source?.[key]
    if (value === null || ['number', 'boolean'].includes(typeof value)) result[key] = value
    else if (typeof value === 'string') {
      // A stringified `{ en, ar }` — what the local API stores when an object is
      // written to a `localized` field — is normalized back to the map it was
      // meant to be, so the DTO never carries raw JSON into the client.
      result[key] = parseLocalizedJson(value) ?? value
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      const localized: Record<string, string> = {}
      for (const locale of ['en', 'ar']) {
        if (typeof value[locale] === 'string') localized[locale] = value[locale]
      }
      if (Object.keys(localized).length) result[key] = localized
    }
  }
  return result as Partial<Record<Keys[number], any>>
}

function rows(value: unknown): RecordData[] {
  return Array.isArray(value) ? value.filter((row) => row && typeof row === 'object') : []
}

export function toPublicMedia(media: RecordData | null | undefined) {
  if (!media || typeof media !== 'object') return null
  return {
    ...publicFields(media, ['id', 'url', 'alt', 'caption', 'mimeType', 'width', 'height']),
    sizes: Object.fromEntries(['thumbnail', 'card', 'medium', 'large'].map((size) => [
      size, publicFields(media.sizes?.[size], ['url', 'width', 'height', 'mimeType']),
    ])),
  }
}

const namedEntity = (value: RecordData | null | undefined) =>
  publicFields(value, ['id', 'name', 'slug', 'icon'])

/**
 * Amenities/features carry their taxonomy so the badge block can group by
 * category instead of rendering one flat cloud. `category` is dropped unless
 * we copy it explicitly — the DTO is an allow-list, not a passthrough — and
 * the category row itself must go through `namedEntity` so its own localized
 * `name` is normalized rather than carried through raw.
 *
 * `sortOrder` is copied for both levels: it is the only ordering signal the
 * editors set, and nothing downstream can recover it once dropped.
 */
const categorizedEntity = (value: RecordData | null | undefined) => {
  const category = typeof value?.category === 'object' ? namedEntity(value.category) : undefined
  return {
    ...publicFields(value, ['id', 'name', 'slug', 'icon', 'sortOrder']),
    ...(category ? { category } : {}),
  }
}

export function toPublicAgent(agent: RecordData | null | undefined) {
  if (!agent || typeof agent !== 'object') return null
  return {
    ...publicFields(agent, ['name', 'phone', 'email', 'licenseNumber', 'licenseExpiryDate']),
    avatar: toPublicMedia(agent.photo),
  }
}

export function toPublicProperty(property: RecordData, role?: string | null) {
  return {
    ...publicFields(property, [
      'id', 'slug', 'title', 'description', 'shortDescription', 'purpose', 'price', 'currency',
      'pricePeriod', 'originalPrice', 'priceType', 'areaUnit', 'bedrooms', 'masterBedrooms',
      'bathrooms', 'guestBathrooms', 'livingRooms', 'diningRooms', 'kitchens', 'maidRooms',
      'maidBathrooms', 'studyRooms', 'parkingSpaces', 'area', 'builtUpArea', 'carpetArea',
      'plotArea', 'balconyArea', 'furnishing', 'orientation', 'floorNumberLevel', 'totalFloors',
      'yearBuilt', 'constructionStatus', 'latitude', 'longitude', 'updatedAt', 'reference',
      'verificationStatus', 'listingCategory',
    ]),
    address: publicFields(property.address, ['addressLine', 'landmark']),
    location: namedEntity(property.location),
    propertyType: namedEntity(property.propertyType),
    propertySubtype: namedEntity(property.propertySubtype),
    project: namedEntity(property.project),
    developer: namedEntity(property.developer),
    // Users are private. The page resolves the separate public agent profile.
    assignedAgent: null as ReturnType<typeof toPublicAgent>,
    viewType: Array.isArray(property.viewType) ? property.viewType.filter((v: unknown) => typeof v === 'string') : [],
    features: rows(property.features).map(categorizedEntity),
    amenities: rows(property.amenities).map(categorizedEntity),
    propertyMedia: rows(property.propertyMedia).map((row) => ({
      ...publicFields(row, ['id', 'isPrimary', 'sortOrder', 'altText', 'caption']),
      media: toPublicMedia(row.media),
    })),
    floorPlans: rows(property.floorPlans).map((row) => ({
      ...publicFields(row, ['id', 'title', 'bedrooms', 'bathrooms', 'area', 'floor']),
      file: toPublicMedia(row.file),
    })),
    videos: rows(property.videos).map((row) => publicFields(row, ['id', 'videoUrl', 'caption', 'provider'])),
    virtualTours: rows(property.virtualTours).map((row) => publicFields(row, ['id', 'tourUrl'])),
    propertyDocuments: rows(property.propertyDocuments)
      .filter((row) => canReadDocument(row.accessLevel, role))
      .map((row) => ({
        ...publicFields(row, ['id', 'accessLevel']),
        documentType: namedEntity(row.documentType),
        file: toPublicMedia(row.file),
      })),
    ratingSummary: {
      ...publicFields(property.ratingSummary, ['average', 'count', 'value', 'location', 'condition', 'accuracy']),
      distribution: publicFields(property.ratingSummary?.distribution, ['1', '2', '3', '4', '5']),
    },
    meta: {
      ...publicFields(property.meta, ['title', 'description']),
      image: toPublicMedia(property.meta?.image),
    },
  }
}

export function toListingAssistantContext(property: RecordData, title: string) {
  const text = (value: unknown): string => {
    const resolved = typeof value === 'string' ? (parseLocalizedJson(value) ?? value) : value
    return typeof resolved === 'string'
      ? resolved
      : resolved && typeof resolved === 'object'
        ? text((resolved as RecordData).en ?? (resolved as RecordData).ar)
        : ''
  }
  return {
    title,
    slug: text(property.slug),
    purpose: text(property.purpose),
    price: typeof property.price === 'number' ? property.price : null,
    currency: text(property.currency) || 'OMR',
    location: text(property.location?.name) || 'Oman',
    type: text(property.propertyType?.name) || 'Residential',
    bedrooms: typeof property.bedrooms === 'number' ? property.bedrooms : null,
    bathrooms: typeof property.bathrooms === 'number' ? property.bathrooms : null,
    area: typeof (property.builtUpArea ?? property.plotArea ?? property.area) === 'number'
      ? property.builtUpArea ?? property.plotArea ?? property.area : null,
    features: rows(property.features).map((row) => text(row.name)).filter(Boolean),
    amenities: rows(property.amenities).map((row) => text(row.name)).filter(Boolean),
    description: text(property.description),
  }
}

export type ListingAssistantContext = ReturnType<typeof toListingAssistantContext>

export function toPublicReview(review: RecordData) {
  return {
    ...publicFields(review, ['id', 'targetType', 'overall', 'title', 'comment', 'createdAt',
      'verifiedInteraction', 'helpfulCount', 'responseBody', 'responseAt']),
    // Only use names if user collection access allowed population. Never fall
    // back to an email address or perform a privileged profile lookup.
    customer: { name: publicFields(review.customer, ['name']).name ?? 'Customer' },
    responseBy: review.responseBy ? { name: publicFields(review.responseBy, ['name']).name ?? 'Staff' } : null,
    propertyCriteria: publicFields(review.propertyCriteria, ['value', 'location', 'condition', 'accuracy']),
    agentCriteria: publicFields(review.agentCriteria, ['responsiveness', 'knowledge', 'professionalism']),
    projectCriteria: publicFields(review.projectCriteria, ['value', 'amenities', 'constructionQuality', 'location']),
  }
}
