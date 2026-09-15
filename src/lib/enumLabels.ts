/**
 * Enum vocabulary for the public property/project pages.
 *
 * Payload stores fields like `viewType`, `orientation`, `constructionStatus`
 * and `projectType` as locale-independent slugs. Rendering the slug — or
 * `slug.replace(/_/g, ' ')`, which the detail pages used to do — ships English
 * onto `/ar`. These helpers resolve a slug through the `enums` message
 * namespace instead.
 *
 * The allow-lists matter: `t()` with an unknown key renders the key path and
 * logs a missing-message error, so an unrecognised value degrades to a
 * de-slugged string rather than a broken key path.
 */

export const ENUM_GROUPS = {
  viewType: ['sea', 'mountain', 'garden', 'pool', 'city', 'street', 'community', 'park'],
  orientation: [
    'north',
    'south',
    'east',
    'west',
    'north_east',
    'north_west',
    'south_east',
    'south_west',
  ],
  /** Shared by `properties.constructionStatus` and `projects.completionStatus`. */
  constructionStatus: ['ready', 'under_construction', 'off_plan', 'renovation'],
  projectType: ['residential', 'commercial', 'mixed_use', 'resort_hospitality'],
  /** Short form for the project stat strip; long-form copy lives in `projects.ownership*`. */
  ownershipType: ['freehold', 'gcc_only', 'citizen_only', 'leasehold'],
  /** `monthly`/`yearly` use dedicated `properties.pricePer*` keys; `total` is filtered out. */
  pricePeriod: ['daily', 'weekly', 'quarterly', 'half_yearly'],
  /** `standard` is filtered out before rendering. */
  listingCategory: ['featured', 'premium', 'new_launch'],
} as const

export type EnumGroup = keyof typeof ENUM_GROUPS

/** Structural type covering both `getTranslations(...)` and `useTranslations(...)`. */
type Translate = (key: string) => string

/**
 * Resolve a single enum slug. Returns `fallback` for empty input, the catalog
 * string for a known slug, and a de-slugged string for anything unrecognised.
 */
export function enumLabel(
  t: Translate,
  group: EnumGroup,
  value: unknown,
  fallback = '',
): string {
  if (typeof value !== 'string' || value.length === 0) return fallback
  const allowed: readonly string[] = ENUM_GROUPS[group]
  if (allowed.includes(value)) return t(`${group}.${value}`)
  return value.replace(/_/g, ' ')
}

/** Resolve an array-valued enum field such as `properties.viewType`. */
export function enumLabels(t: Translate, group: EnumGroup, values: unknown): string[] {
  if (!Array.isArray(values)) return []
  return values.map((value) => enumLabel(t, group, value)).filter((label) => label.length > 0)
}
