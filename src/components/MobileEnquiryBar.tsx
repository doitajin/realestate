'use client'

import { useTranslations } from 'next-intl'
import { Calendar, MessageSquare } from 'lucide-react'

export function MobileEnquiryBar({
  priceLabel,
  pricePeriodLabel,
  reference,
}: {
  priceLabel: string
  pricePeriodLabel: string | null
  reference?: string | null
}) {
  const t = useTranslations('properties')

  const jumpTo = (tab: 'viewing' | 'enquiry') => {
    const panel = document.getElementById('booking-panel') || document.getElementById('enquiry-panel')
    const targetBtn = document.getElementById(
      tab === 'viewing' ? 'tab-viewing' : 'tab-enquiry',
    ) as HTMLButtonElement | null
    if (targetBtn && targetBtn.getAttribute('aria-selected') !== 'true') {
      targetBtn.click()
    }
    panel?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-[120] flex items-center justify-between gap-3 border-t border-base-200 bg-base-100/95 px-4 py-3 backdrop-blur-lg shadow-[0_-6px_20px_-8px_rgba(15,23,42,0.25)] lg:hidden"
      role="region"
      aria-label={t('quickEnquiry')}
    >
      <div className="flex min-w-0 flex-col">
        <span className="truncate font-display text-base font-extrabold leading-tight tracking-tight text-primary sm:text-lg">
          {priceLabel}
        </span>
        <div className="flex items-center gap-2 text-[11px] text-base-content/70">
          {pricePeriodLabel && <span className="font-semibold">{pricePeriodLabel}</span>}
          {reference && <span className="font-mono">{reference}</span>}
        </div>
      </div>

      <div className="flex flex-shrink-0 items-center gap-2">
        <button
          type="button"
          className="btn btn-outline btn-sm h-11 gap-1.5 rounded-xl border-base-300 px-3 text-xs font-bold"
          onClick={() => jumpTo('viewing')}
        >
          <Calendar className="h-3.5 w-3.5 text-primary" />
          <span>{t('bookViewingShort')}</span>
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm h-11 gap-1.5 rounded-xl px-4 text-xs font-bold"
          onClick={() => jumpTo('enquiry')}
        >
          <MessageSquare className="h-3.5 w-3.5" />
          <span>{t('enquireCta')}</span>
        </button>
      </div>
    </div>
  )
}
