import React from 'react'
import { getLocale, getTranslations } from 'next-intl/server'
import { Eyebrow } from '@/components/primitives/Eyebrow'
import { Icon } from '@/components/Icon'
import { locText } from '@/lib/i18n-text'
import { FaStar } from 'react-icons/fa6'

export type BadgeItem = {
  id?: string | number
  name?: unknown
  icon?: string
  /** Localized category name, present when the taxonomy relationship was populated. */
  category?: { id?: string | number; name?: unknown } | null
}

export type HighlightItem = {
  id?: string | number
  icon?: string
  title?: unknown
  description?: unknown
}

type BadgeGroup = { key: string; label: unknown; items: BadgeItem[] }

/**
 * Split a badge list into category groups.
 *
 * Category headings are **only** emitted when the data actually carries them.
 * Falling back to a hardcoded "Other" heading would put an English string on
 * `/ar` (the label catalogue has no such key, and a literal default here is
 * exactly the pattern the callers below were cleaned up to avoid), so
 * uncategorized rows are simply rendered unlabeled, in place of the single
 * flat group this component used to show.
 *
 * Ordering: categories follow `sortOrder` (all equal by default, so the
 * incoming relationship order is preserved), and rows inside a group do too.
 * The first-seen position of a category decides where its whole group sits,
 * so a sorted list does not get its groups shuffled.
 */
function groupByCategory(items: BadgeItem[]): { groups: BadgeGroup[]; ungrouped: BadgeItem[] } {
  const groups: BadgeGroup[] = []
  const ungrouped: BadgeItem[] = []
  const index = new Map<string, number>()

  for (const item of items) {
    const category = item.category && typeof item.category === 'object' ? item.category : null
    const label = locText(category?.name)
    if (!category || !label) {
      ungrouped.push(item)
      continue
    }
    const key = String(category.id ?? label)
    const existing = index.get(key)
    if (existing === undefined) {
      index.set(key, groups.length)
      groups.push({ key, label: category.name, items: [item] })
    } else {
      groups[existing].items.push(item)
    }
  }

  return { groups, ungrouped }
}

/**
 * Renders the amenities / features badge block, plus the optional
 * `customHighlights` cards.
 *
 * All four headings resolve from the `properties` namespace when the caller
 * does not override them — there are deliberately no English string defaults,
 * because a literal default silently survives call-site cleanup and ships
 * English onto `/ar`. Project pages pass their own copy from the `projects`
 * namespace.
 */
export async function AmenityFeatureBadges({
  amenities,
  features,
  customHighlights,
  eyebrow,
  heading,
  featuresHeading,
  amenitiesHeading,
  combinedHeading,
}: {
  amenities: BadgeItem[]
  features: BadgeItem[]
  customHighlights?: HighlightItem[]
  eyebrow?: string
  heading?: string
  featuresHeading?: string
  amenitiesHeading?: string
  combinedHeading?: string
}) {
  if (features.length === 0 && amenities.length === 0 && (customHighlights?.length ?? 0) === 0)
    return null

  const [t, locale] = await Promise.all([getTranslations('properties'), getLocale()])

  const resolvedEyebrow = eyebrow ?? t('amenitiesEyebrow')
  const resolvedHeading = heading ?? t('amenitiesHeading')
  const resolvedFeaturesHeading = combinedHeading ?? featuresHeading ?? t('propertyFeaturesHeading')
  const resolvedAmenitiesHeading = combinedHeading ?? amenitiesHeading ?? t('communityFacilitiesHeading')

  return (
    <section className="flex flex-col gap-6 rounded-xl bg-base-200/80 p-4 shadow-soft ring-1 ring-base-content/5">
      <div className="flex flex-col gap-1">
        <Eyebrow>{resolvedEyebrow}</Eyebrow>
        <h2>{resolvedHeading}</h2>
      </div>

      {customHighlights && customHighlights.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {customHighlights.map((highlight, i) => {
            const title = locText(highlight.title, locale)
            const description = locText(highlight.description, locale)
            if (!title && !description) return null
            return (
              <div
                key={highlight.id ?? i}
                className="flex items-start gap-3.5 rounded-2xl border border-base-200 bg-base-100 p-4 shadow-xs transition-colors hover:border-primary/40"
              >
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon name={highlight.icon} className="text-xl" />
                </div>
                <div>
                  {title && (
                    <h3 className="font-display text-sm font-bold text-base-content">{title}</h3>
                  )}
                  {description && (
                    <p className="mt-0.5 text-xs leading-relaxed text-base-content/70">{description}</p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {features.length > 0 && (
        <div className="flex flex-col gap-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-base-content/70">
            {resolvedFeaturesHeading}
          </h3>
          <BadgeList items={features} locale={locale} variant="feature" />
        </div>
      )}

      {amenities.length > 0 && (
        <div className="flex flex-col gap-2.5 pt-2">
          {!(combinedHeading && features.length > 0) && (
            <h3 className="text-xs font-bold uppercase tracking-wider text-base-content/70">
              {resolvedAmenitiesHeading}
            </h3>
          )}
          <BadgeList items={amenities} locale={locale} variant="amenity" />
        </div>
      )}
    </section>
  )
}

/**
 * Renders a badge list, inserting a category heading wherever the taxonomy is
 * available. With no categories at all this is byte-for-byte the old flat
 * `flex-wrap` row, so uncategorized catalogues are unaffected.
 */
function BadgeList({
  items,
  locale,
  variant,
}: {
  items: BadgeItem[]
  locale: string
  variant: 'feature' | 'amenity'
}) {
  const { groups, ungrouped } = groupByCategory(items)
  const single = groups.length === 0

  const badge = (item: BadgeItem) =>
    variant === 'feature' ? (
      <span
        key={`feature-${item.id}`}
        className="badge badge-lg gap-1.5 border-primary/20 bg-primary/5 px-3.5 py-3 text-xs font-semibold text-primary shadow-2xs"
      >
        {item.icon ? <Icon name={item.icon} className="text-[10px]" /> : <FaStar className="text-[10px]" />}
        <span>{locText(item.name, locale)}</span>
      </span>
    ) : (
      <span
        key={`amenity-${item.id}`}
        className="badge badge-lg gap-1.5 border-base-200 bg-base-100 px-3.5 py-3 text-xs font-semibold text-base-content shadow-2xs"
      >
        {item.icon ? <Icon name={item.icon} className="text-[12px] text-primary" /> : <span className="font-bold text-primary">✓</span>}
        <span>{locText(item.name, locale)}</span>
      </span>
    )

  if (single) return <div className="flex flex-wrap gap-2">{items.map(badge)}</div>

  return (
    <div className="flex flex-col gap-4">
      {groups.map((group) => (
        <div key={group.key} className="flex flex-col gap-2">
          <h4 className="text-[11px] font-semibold text-base-content/60">
            {locText(group.label, locale)}
          </h4>
          <div className="flex flex-wrap gap-2">{group.items.map(badge)}</div>
        </div>
      ))}
      {ungrouped.length > 0 && (
        <div className="flex flex-wrap gap-2">{ungrouped.map(badge)}</div>
      )}
    </div>
  )
}
