import type { Payload } from 'payload'

/**
 * Shared builder for the Payload `where` clause that matches published
 * properties against a customer's saved property preferences.
 *
 * Why this exists: preference matching previously lived inline in the customer
 * dashboard and matched free-text locations with `like` against
 * `locations.name` + `address.city`. That silently broke the feature — a
 * customer who typed "Muscat" did NOT match a listing filed under "Seeb",
 * "Al Mouj" or "Bawshar", even though those are all inside Muscat. Match
 * quality is the whole point of the feature, so the resolution is now
 * hierarchy-aware and shared.
 *
 * Location resolution strategy (in order):
 *   1. Exact / partial match on `locations.name` (and `slug`) in the active
 *      locale, which yields seed location ids.
 *   2. Walk the `parent` tree downward from every matched location so a match
 *      on a governorate ("Muscat") also covers its wilayats/cities/areas.
 *   3. Fall back to free-text columns on the property itself
 *      (address.city / area / wilayat / governorate / neighborhood) for
 *      listings that were entered without a catalogued location.
 *
 * All free-text comparisons are case-insensitive so "muscat" works.
 */

export type PropertyPreferenceInput = {
  buyRentPreference?: string | null
  budgetMin?: number | null
  budgetMax?: number | null
  preferredLocations?: string[] | null
}

/** The `purpose` values that satisfy each buy/rent intent. */
export function purposesForPreference(pref?: string | null): string[] | null {
  if (pref === 'buy') return ['sale']
  if (pref === 'rent') return ['rent', 'lease']
  return null // 'either' or unset — no purpose constraint
}

/** Does the customer have any preference worth filtering on? */
export function hasPropertyPreferences(prefs: PropertyPreferenceInput | null | undefined): boolean {
  if (!prefs) return false
  return (
    !!prefs.buyRentPreference ||
    prefs.budgetMin != null ||
    prefs.budgetMax != null ||
    (Array.isArray(prefs.preferredLocations) && prefs.preferredLocations.some((l) => !!String(l ?? '').trim()))
  )
}

/** Non-empty, trimmed preference location strings. */
export function cleanPreferredLocations(prefs: PropertyPreferenceInput | null | undefined): string[] {
  if (!Array.isArray(prefs?.preferredLocations)) return []
  return prefs.preferredLocations
    .filter((l): l is string => typeof l === 'string')
    .map((l) => l.trim())
    .filter(Boolean)
}

/**
 * Resolve the free-text preference locations into a list of location ids,
 * expanding each hit to include its whole descendant subtree.
 *
 * Returns the ids and whether the resolution actually found anything — callers
 * need to distinguish "customer named locations we recognise" from "customer
 * named locations we don't", because in the latter case falling back to a bare
 * free-text match on the property address is the only sensible behaviour, and
 * it should not be combined with an id filter that would over-constrain.
 */
export async function resolveLocationIds(
  payload: Payload,
  names: string[],
  locale: string,
): Promise<{ ids: number[]; matchedAny: boolean }> {
  if (!names.length) return { ids: [], matchedAny: false }

  // Step 1: find catalogued locations whose name/slug contains any typed value.
  const or: any[] = []
  for (const n of names) {
    or.push({ name: { like: n } })
    or.push({ slug: { like: n } })
  }

  const seeds = await payload
    .find({
      collection: 'locations',
      where: {
        and: [{ isActive: { not_equals: false } }, { or }],
      },
      limit: 100,
      depth: 0,
      locale: locale as any,
      overrideAccess: true,
    })
    .catch(() => ({ docs: [] as any[] }))

  if (!seeds.docs.length) return { ids: [], matchedAny: false }

  // Step 2: expand each seed downward through the `parent` relation. Bounded
  // breadth-first walk — the locations tree is small and shallow, but the cap
  // prevents a misconfigured cycle from looping forever.
  const collected = new Set<number>(seeds.docs.map((d: any) => Number(d.id)))
  let frontier = Array.from(collected)
  const MAX_DEPTH = 6

  for (let depth = 0; depth < MAX_DEPTH && frontier.length; depth++) {
    const children = await payload
      .find({
        collection: 'locations',
        where: { parent: { in: frontier } },
        limit: 500,
        depth: 0,
        pagination: false,
        overrideAccess: true,
      })
      .catch(() => ({ docs: [] as any[] }))

    const next: number[] = []
    for (const child of children.docs as any[]) {
      const id = Number(child.id)
      if (!collected.has(id)) {
        collected.add(id)
        next.push(id)
      }
    }
    frontier = next
  }

  return { ids: Array.from(collected), matchedAny: true }
}

/**
 * Build the additional `and` conditions for a preference-driven property query.
 * Returns an array of Payload where fragments; empty when nothing applies.
 *
 * Callers are expected to always include `status: published` themselves.
 */
export async function buildPreferenceConditions(
  payload: Payload,
  prefs: PropertyPreferenceInput | null | undefined,
  locale: string,
): Promise<any[]> {
  const and: any[] = []
  if (!prefs) return and

  const purposes = purposesForPreference(prefs.buyRentPreference)
  if (purposes) {
    and.push(purposes.length === 1 ? { purpose: { equals: purposes[0] } } : { purpose: { in: purposes } })
  }

  if (prefs.budgetMin != null) and.push({ price: { greater_than_equal: Number(prefs.budgetMin) } })
  if (prefs.budgetMax != null) and.push({ price: { less_than_equal: Number(prefs.budgetMax) } })

  const names = cleanPreferredLocations(prefs)
  if (names.length) {
    const { ids } = await resolveLocationIds(payload, names, locale)
    const conditions: any[] = []
    if (ids.length) conditions.push({ location: { in: ids } })
    // Free-text fallbacks: covers listings entered without a catalogued
    // location. Payload's `like` is already case-insensitive on Postgres
    // (ILIKE), so "muscat" matches "Muscat".
    for (const n of names) {
      conditions.push(
        { 'address.city': { like: n } },
        { 'address.area': { like: n } },
        { 'address.wilayat': { like: n } },
        { 'address.governorate': { like: n } },
        { 'address.neighborhood': { like: n } },
      )
    }
    and.push({ or: conditions })
  }

  return and
}
