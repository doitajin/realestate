import { getLocalizedPath } from '@/i18n/path'
import { parseLocalizedJson } from '@/i18n/localized'

/**
 * A loosely-typed view of a saved search record (server or API shape).
 * `location` / `propertyType` are localized text fields that store the
 * relationship *id* of the chosen location / type.
 */
export type SavedSearchLike = {
  id?: number | string
  name?: unknown
  purpose?: string | null
  propertyType?: unknown
  location?: unknown
  minPrice?: number | null
  maxPrice?: number | null
  bedrooms?: number | null
  bathrooms?: number | null
  minArea?: number | null
  furnishing?: string | null
  alertsEnabled?: boolean | null
  [k: string]: unknown
}

/** Pull a raw string out of a field that may be localized (`{ en, ar }`) or a plain string. */
export function localizedValue(v: unknown): string | undefined {
  const value = typeof v === 'string' ? (parseLocalizedJson(v) ?? v) : v
  if (value == null) return undefined
  if (typeof value === 'string') return value
  if (typeof value === 'object') {
    const o = value as Record<string, unknown>
    const hit = o.en ?? o.ar ?? Object.values(o)[0]
    return typeof hit === 'string' ? hit : undefined
  }
  return undefined
}

/**
 * Read **one** locale out of a possibly-localized value.
 *
 * The per-locale counterpart of `localizedValue`, which collapses `{ en, ar }`
 * to a single string. That collapse is fine for a URL parameter but wrong for
 * anything a reader sees: it hands back the English side even when the copy
 * being assembled is Arabic, so an Arabic-named saved search gets pasted into an
 * Arabic sentence in English. Callers that build per-locale copy must use this.
 *
 * Returns `undefined` (never a cross-locale substitute) when the requested
 * locale is absent, so the caller can supply its own fallback copy.
 */
export function localizedValueFor(v: unknown, locale: 'en' | 'ar'): string | undefined {
  const value = typeof v === 'string' ? (parseLocalizedJson(v) ?? v) : v
  if (value == null) return undefined
  if (typeof value === 'string') return value
  if (typeof value === 'object') {
    const hit = (value as Record<string, unknown>)[locale]
    return typeof hit === 'string' && hit.trim() ? hit : undefined
  }
  return undefined
}

/** Map a saved search's criteria to the property-listing query params. */
export function savedSearchToQuery(s: SavedSearchLike): Record<string, string> {
  const q: Record<string, string> = {}
  if (s.purpose) q.purpose = s.purpose
  const location = localizedValue(s.location)
  if (location) q.location = location
  const propertyType = localizedValue(s.propertyType)
  if (propertyType) q.propertyType = propertyType
  if (s.minPrice != null) q.minPrice = String(s.minPrice)
  if (s.maxPrice != null) q.maxPrice = String(s.maxPrice)
  if (s.bedrooms != null) q.bedrooms = String(s.bedrooms)
  if (s.bathrooms != null) q.bathrooms = String(s.bathrooms)
  if (s.minArea != null) q.minArea = String(s.minArea)
  if (s.furnishing) q.furnished = s.furnishing // listings page uses `furnished`
  return q
}

/** Build a localized href to the listings page pre-filtered by a saved search. */
export function savedSearchListingHref(locale: string, s: SavedSearchLike): string {
  const qs = new URLSearchParams(savedSearchToQuery(s)).toString()
  return getLocalizedPath(locale, `/properties/search${qs ? `?${qs}` : ''}`)
}

/**
 * Does a property match a saved search's criteria?
 * `property` should carry already-resolved ids for location / propertyType.
 */
export function propertyMatchesSavedSearch(
  property: {
    purpose?: string | null
    location?: string | number | null
    propertyType?: string | number | null
    price?: number | null
    bedrooms?: number | null
    bathrooms?: number | null
    area?: number | null
    furnishing?: string | null
  },
  s: SavedSearchLike,
): boolean {
  if (s.purpose && s.purpose !== property.purpose) return false

  const location = localizedValue(s.location)
  if (location && property.location != null && String(location) !== String(property.location)) return false

  const propertyType = localizedValue(s.propertyType)
  if (propertyType && property.propertyType != null && String(propertyType) !== String(property.propertyType))
    return false

  if (s.minPrice != null && (property.price ?? 0) < s.minPrice) return false
  if (s.maxPrice != null && (property.price ?? 0) > s.maxPrice) return false
  if (s.bedrooms != null && (property.bedrooms ?? 0) < s.bedrooms) return false
  if (s.bathrooms != null && (property.bathrooms ?? 0) < s.bathrooms) return false
  if (s.minArea != null && (property.area ?? 0) < s.minArea) return false
  if (s.furnishing && s.furnishing !== property.furnishing) return false

  return true
}
