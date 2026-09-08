import React from 'react'
import { useTranslations } from 'next-intl'

/**
 * Mandatory listing transparency notice.
 *
 * Royal Decree 79/2025 / consumer-protection expectations: advertising must not
 * be misleading, and the listing must state that figures are indicative and
 * show when the information was last verified.
 */
export function ListingDisclaimer({ updatedAt }: { updatedAt?: string | null }) {
  const t = useTranslations('compliance')

  let updatedLabel: string | null = null
  if (updatedAt) {
    const date = new Date(updatedAt)
    if (!Number.isNaN(date.getTime())) {
      updatedLabel = date.toISOString().slice(0, 10)
    }
  }

  return (
    <section
      className="rounded-2xl border border-base-200 bg-base-200/40 p-4"
      aria-label={t('listingDisclaimerTitle')}
    >
      <h2 className="text-xs font-bold uppercase tracking-wider text-base-content/60">
        {t('listingDisclaimerTitle')}
      </h2>
      <p className="mt-2 text-xs leading-relaxed text-base-content/70">
        {t('listingDisclaimer')}
      </p>
      {updatedLabel && (
        <p className="mt-2 text-[11px] text-base-content/50">
          {t('lastUpdated')}: <time dateTime={updatedAt!}>{updatedLabel}</time>
        </p>
      )}
    </section>
  )
}
