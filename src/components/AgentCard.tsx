'use client'

import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import { pickLocalized } from '@/i18n/localized'
import { RatingStars } from '@/components/reviews/RatingStars'
import { isLicenceExpired } from '@/lib/licence'

export const AgentCard = ({ agent }: { agent: any }) => {
  const t = useTranslations('agents')
  const tCompliance = useTranslations('compliance')
  const locale = useLocale()
  const name: string =
    typeof agent.name === 'string' ? agent.name : pickLocalized(agent.name as any, locale)
  const initials = name
    .split(' ')
    .map((w: string) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const phone = agent.phone || ''
  const email = agent.email || ''

  const ratingSummary = agent.ratingSummary || {}
  const ratingCount = Number(ratingSummary.count ?? 0)
  const ratingAverage = Number(ratingSummary.average ?? 0)

  return (
    <div className="card group bg-base-100 shadow-sm ring-1 ring-base-300/60 transition-all duration-300 hover:shadow-md hover:ring-primary/40">
      <div className="card-body items-center text-center gap-4">
        <div className="relative">
          <div className="avatar">
            <div className="w-24 ring-4 ring-base-200 group-hover:ring-primary transition-colors">
              {agent.avatar?.url ? (
                <Image
                  src={agent.avatar.url}
                  alt={name}
                  width={96}
                  height={96}
                  className="object-cover"
                />
              ) : (
                <span className="font-display font-bold text-2xl text-primary bg-primary/10 flex items-center justify-center h-full w-full">
                  {initials}
                </span>
              )}
            </div>
          </div>
          <span className="absolute -bottom-0 right-0 size-6 bg-success border-2 border-base-100 flex items-center justify-center text-white text-[10px]" title={t('active')}>
            ✓
          </span>
        </div>

        <span className="badge badge-soft text-success gap-1">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
          {t('verifiedSpecialist')}
        </span>

        <div>
          <h3 className="card-title justify-center text-xl">{name}</h3>
          <p className="text-xs text-base-content/60 font-medium">
            {t('omanPartner')}
          </p>
        </div>

        {/* Royal Decree 79/2025 — licence details must be visible to consumers. */}
        {agent.licenseNumber && (
          <div className="w-full rounded-xl bg-base-200/50 px-3 py-2 text-left">
            <span className="block text-[10px] font-semibold uppercase tracking-wide text-base-content/50">
              {tCompliance('mohupLicense')}
            </span>
            <span className="font-mono text-xs font-semibold text-base-content">
              {agent.licenseNumber}
            </span>
            {isLicenceExpired(agent.licenseExpiryDate) && (
              <span className="ml-2 badge badge-sm text-error">{tCompliance('licenseExpired')}</span>
            )}
          </div>
        )}

        {ratingCount > 0 && (
          <div className="flex items-center justify-center gap-1.5" title={`${ratingAverage.toFixed(1)} / 5`}>
            <RatingStars value={ratingAverage} size={14} />
            <span className="text-xs font-semibold text-base-content/80">{ratingAverage.toFixed(1)}</span>
            <span className="text-xs text-base-content/50">({ratingCount})</span>
          </div>
        )}

        <div className="card-actions w-full flex-col mt-1">
          {phone && (
            <a
              href={`https://api.whatsapp.com/send?phone=${phone.replace(/[^0-9]/g, '')}&text=${encodeURIComponent(t('whatsappAdvisor'))}`}
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary btn-sm w-full gap-1.5"
            >
              <span>{t('whatsappAdvisor')}</span>
            </a>
          )}
          {email && (
            <a
              href={`mailto:${email}`}
              className="btn btn-outline btn-sm w-full"
            >
              <span>{t('sendEmail')}</span>
            </a>
          )}
        </div>
      </div>
    </div>
  )
}