'use client'

import React from 'react'
import { useTranslations } from 'next-intl'
import { FaWhatsapp } from 'react-icons/fa6'

export interface ProjectMobileBarProps {
  projectName: string
  startingPriceLabel?: string
  statusLabel?: string
  developerPhone?: string
}

export function ProjectMobileBar({
  projectName,
  startingPriceLabel,
  statusLabel,
  developerPhone,
}: ProjectMobileBarProps) {
  const t = useTranslations('projects')
  const phone = (developerPhone || '+96890000000').replace(/[^0-9]/g, '')
  const whatsappUrl = `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(
    t('mobileWhatsAppMessage', { project: projectName }),
  )}`

  const scrollToInquiry = () => {
    const el = document.getElementById('project-inquiry')
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-base-100/95 backdrop-blur-lg border-t border-base-200 px-4 py-3 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] flex items-center justify-between gap-3">
      <div className="flex flex-col min-w-0 pr-2">
        {startingPriceLabel ? (
          <>
            <span className="text-[10px] uppercase font-bold tracking-wider text-base-content/60">
              {t('mobileStartingFrom')}
            </span>
            <span className="text-sm font-bold text-primary font-display truncate">{startingPriceLabel}</span>
          </>
        ) : (
          <>
            <span className="text-[10px] uppercase font-bold tracking-wider text-base-content/60">
              {t('mobileStatus')}
            </span>
            <span className="text-xs font-semibold text-base-content truncate">
              {statusLabel ?? t('mobileActiveDevelopment')}
            </span>
          </>
        )}
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noreferrer"
          className="btn btn-circle btn-sm border-none bg-secondary text-secondary-content shadow-sm hover:bg-secondary/90"
          aria-label="WhatsApp"
        >
          <FaWhatsapp className="text-base" />
        </a>

        <button
          type="button"
          onClick={scrollToInquiry}
          className="btn btn-primary btn-sm rounded-xl px-4 text-xs font-bold shadow-sm"
        >
          {t('mobileInquire')}
        </button>
      </div>
    </div>
  )
}
