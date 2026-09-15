import Link from 'next/link'
import React from 'react'
import { getTranslations } from 'next-intl/server'
import { FaFilePdf, FaLocationDot } from 'react-icons/fa6'
import { ShareButtons } from '@/components/ShareButtons'

export async function ProjectHeader({
  name,
  locationName,
  locationSlug,
  developerName,
  reference,
  expectedCompletionDate,
  startingPriceLabel,
  priceRangeMaxLabel,
  brochureUrl,
  shareUrl,
  shareTitle,
}: {
  name: string
  locationName: string
  locationSlug?: string
  developerName?: string
  reference?: string
  expectedCompletionDate?: string
  startingPriceLabel?: string | null
  priceRangeMaxLabel?: string | null
  brochureUrl?: string | null
  shareUrl: string
  shareTitle: string
}) {
  const t = await getTranslations('projects')

  return (
    <header className="flex flex-col gap-6 border-b border-base-200 pb-6 md:flex-row md:items-end md:justify-between">
      <div className="flex max-w-3xl flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            <span className="h-px w-6 bg-primary/60" />
            {t('masterDevelopment')}
          </span>
          {reference && (
            <span className="badge badge-sm badge-ghost font-mono text-[11px] text-base-content/60">
              {t('refLabel')} {reference}
            </span>
          )}
          {expectedCompletionDate && (
            <span className="badge badge-sm badge-outline text-[11px] font-semibold text-primary">
              {t('handoverLabel', { date: expectedCompletionDate })}
            </span>
          )}
        </div>

        <h1 className="font-display text-3xl font-bold leading-tight tracking-tight text-base-content sm:text-4xl lg:text-5xl">
          {name}
        </h1>

        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 text-sm text-base-content/70">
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
            {developerName && (
              <>
                <span className="text-base-300">•</span>
                <span>{t('byDeveloperInline', { name: developerName })}</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Quick Pricing / Inquire Top Card */}
      <div className="flex flex-col items-start gap-2 md:items-end">
        {startingPriceLabel && (
          <div className="flex flex-col md:items-end">
            <span className="text-xs font-semibold uppercase tracking-wider text-base-content/60">
              {priceRangeMaxLabel ? t('priceRangeLabel') : t('startingPriceLabel')}
            </span>
            <span className="font-display text-2xl font-bold text-primary sm:text-3xl">
              {startingPriceLabel}
              {priceRangeMaxLabel && (
                <span className="text-lg font-semibold text-base-content/50">
                  {' '}
                  –{' '}
                  {priceRangeMaxLabel}
                </span>
              )}
            </span>
          </div>
        )}
        <div className="flex items-center gap-2">
          {brochureUrl && (
            <a
              href={brochureUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-sm btn-outline gap-1.5 rounded-xl text-xs font-semibold"
            >
              <FaFilePdf className="text-sm text-error" />
              <span>{t('downloadBrochure')}</span>
            </a>
          )}
          <ShareButtons url={shareUrl} title={shareTitle} />
        </div>
      </div>
    </header>
  )
}
