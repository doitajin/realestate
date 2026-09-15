'use client'

import { useTranslations } from 'next-intl'

export function MobileEnquiryBar({
  priceLabel,
  pricePeriodLabel,
}: {
  priceLabel: string
  pricePeriodLabel: string | null
}) {
  const t = useTranslations('properties')

  const handleEnquire = () => {
    const panel = document.getElementById('enquiry-panel')
    const enquiryTab = document.getElementById('tab-enquiry') as HTMLButtonElement | null
    if (enquiryTab && !enquiryTab.classList.contains('is-active')) enquiryTab.click()
    panel?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-[120] flex items-center justify-between gap-4 border-t border-base-200 bg-base-100/95 px-4 py-3 backdrop-blur-lg shadow-[0_-6px_20px_-8px_rgba(15,23,42,0.25)] lg:hidden"
      role="region"
      aria-label={t('quickEnquiry')}
    >
      <div className="flex min-w-0 flex-col">
        <span className="truncate font-display text-lg font-extrabold leading-tight tracking-tight text-primary">
          {priceLabel}
        </span>
        {pricePeriodLabel && (
          <span className="text-xs font-semibold text-base-content/70">{pricePeriodLabel}</span>
        )}
      </div>
      <button
        type="button"
        className="btn btn-primary h-12 flex-shrink-0 px-8 text-base font-bold"
        onClick={handleEnquire}
      >
        {t('enquireCta')}
      </button>
    </div>
  )
}
