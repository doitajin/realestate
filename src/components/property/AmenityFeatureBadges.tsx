import React from 'react'
import { getLocale, getTranslations } from 'next-intl/server'
import { Eyebrow } from '@/components/primitives/Eyebrow'
import { Icon } from '@/components/Icon'
import { locText } from '@/lib/i18n-text'
import { FaStar } from 'react-icons/fa6'

export type BadgeItem = { id?: string | number; name?: unknown; icon?: string }

export type HighlightItem = {
  id?: string | number
  icon?: string
  title?: unknown
  description?: unknown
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
    <section className="flex flex-col gap-6 rounded-3xl bg-base-200/80 p-4 shadow-soft ring-1 ring-base-content/5">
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
          <div className="flex flex-wrap gap-2">
            {features.map((f) => (
              <span
                key={`feature-${f.id}`}
                className="badge badge-lg gap-1.5 border-primary/20 bg-primary/5 px-3.5 py-3 text-xs font-semibold text-primary shadow-2xs"
              >
                {f.icon ? <Icon name={f.icon} className="text-[10px]" /> : <FaStar className="text-[10px]" />}
                <span>{locText(f.name, locale)}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {amenities.length > 0 && (
        <div className="flex flex-col gap-2.5 pt-2">
          {!(combinedHeading && features.length > 0) && (
            <h3 className="text-xs font-bold uppercase tracking-wider text-base-content/70">
              {resolvedAmenitiesHeading}
            </h3>
          )}
          <div className="flex flex-wrap gap-2">
            {amenities.map((a) => (
              <span
                key={`amenity-${a.id}`}
                className="badge badge-lg gap-1.5 border-base-200 bg-base-100 px-3.5 py-3 text-xs font-semibold text-base-content shadow-2xs"
              >
                {a.icon ? <Icon name={a.icon} className="text-[12px] text-primary" /> : <span className="font-bold text-primary">✓</span>}
                <span>{locText(a.name, locale)}</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
