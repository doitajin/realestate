import Link from 'next/link'
import React from 'react'
import { getTranslations } from 'next-intl/server'
import { FaCheck, FaLocationDot } from 'react-icons/fa6'
import { FavoriteButton } from '@/components/FavoriteButton'
import { ShareButtons } from '@/components/ShareButtons'
import { enumLabel } from '@/lib/enumLabels'

export async function PropertyHeader({
  purposeName,
  verificationStatus,
  listingCategory,
  reference,
  title,
  locationName,
  locationSlug,
  projectName,
  projectSlug,
  developerName,
  developerSlug,
  addressLine,
  priceType,
  priceLabel,
  pricePeriodLabel,
  originalPriceLabel,
  pricePerSqmLabel,
  propertyId,
  shareUrl,
  shareTitle,
}: {
  purposeName: string
  verificationStatus?: string
  listingCategory?: string
  reference?: string
  title: string
  locationName: string
  locationSlug?: string
  projectName?: string
  projectSlug?: string
  developerName?: string
  developerSlug?: string
  addressLine?: string
  priceType?: string
  priceLabel: string
  pricePeriodLabel?: string | null
  originalPriceLabel?: string | null
  pricePerSqmLabel?: string | null
  propertyId: string
  shareUrl: string
  shareTitle: string
}) {
  const [t, te] = await Promise.all([getTranslations('properties'), getTranslations('enums')])

  return (
    <header className="flex flex-col gap-6 border-b border-base-200 pb-6 md:flex-row md:items-end md:justify-between">
      <div className="flex max-w-3xl flex-col gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="badge px-3 py-2.5 text-xs font-semibold badge-primary">{purposeName}</span>
          {verificationStatus === 'verified' && (
            <span className="badge gap-1 px-3 py-2.5 text-xs font-semibold text-white text-success">
              <FaCheck className="text-[10px]" /> {t('verifiedListing')}
            </span>
          )}
          {listingCategory && listingCategory !== 'standard' && (
            <span className="badge border-primary px-3 py-2.5 text-xs font-semibold capitalize text-primary badge-outline">
              {enumLabel(te, 'listingCategory', listingCategory)}
            </span>
          )}
          {reference && (
            <span className="badge px-3 py-2.5 font-mono text-[11px] text-base-content/60 badge-ghost">
              {t('refLabel')} {reference}
            </span>
          )}
        </div>

        <h1>{title}</h1>

        <div className="flex flex-col gap-1 text-sm text-base-content/70">
          <div className="flex flex-wrap items-center gap-2">
            <FaLocationDot className="flex-shrink-0 text-primary" />
            {locationSlug ? (
              <Link
                href={`/locations/${locationSlug}`}
                className="font-medium underline decoration-base-300 underline-offset-4 hover:text-primary"
              >
                {locationName}
              </Link>
            ) : (
              <span>{locationName}</span>
            )}

            {projectName && projectSlug && (
              <>
                <span className="text-base-300">•</span>
                <Link
                  href={`/projects/${projectSlug}`}
                  className="badge badge-sm text-[11px] font-semibold text-primary badge-outline hover:bg-primary hover:text-white"
                >
                  {t('partOfProject', { name: projectName })}
                </Link>
              </>
            )}

            {developerName && developerSlug && (
              <>
                <span className="text-base-300">•</span>
                <Link href={`/developers/${developerSlug}`} className="text-xs hover:text-primary">
                  {t('byDeveloper', { name: developerName })}
                </Link>
              </>
            )}
          </div>

          {addressLine && <p className="pl-5 text-xs text-base-content/50">{addressLine}</p>}
        </div>
      </div>

      {/* Pricing / Share Top Box */}
      <div className="flex flex-col items-start gap-2 md:items-end">
        <div className="flex flex-col md:items-end">
          <span className="text-xs font-semibold uppercase tracking-wider text-base-content/60">
            {priceType === 'on_request' ? t('pricingLabel') : t('askingPrice')}
          </span>
          <div className="flex items-baseline gap-2">
            <span className="font-display text-3xl font-bold text-primary sm:text-4xl">{priceLabel}</span>
            {pricePeriodLabel && (
              <span className="text-sm font-semibold text-base-content/70">{pricePeriodLabel}</span>
            )}
          </div>
          {originalPriceLabel && (
            <span className="text-xs text-base-content/50 line-through">
              {t('wasPrice', { price: originalPriceLabel })}
            </span>
          )}
          {pricePerSqmLabel && (
            <span className="text-xs font-medium text-base-content/60 tabular-nums">
              {pricePerSqmLabel}
            </span>
          )}
        </div>

        <div className="mt-1 flex items-center gap-2">
          <FavoriteButton propertyId={propertyId} />
          <ShareButtons url={shareUrl} title={shareTitle} />
        </div>
      </div>
    </header>
  )
}
