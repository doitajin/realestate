import React from 'react'
import { useTranslations } from 'next-intl'
import { isLicenceExpired } from '@/lib/licence'

export function AssignedAgentCard({
  agentName,
  agentPhone,
  title,
  reference,
  agentAvatarUrl,
  licenseNumber,
  licenseExpiryDate,
}: {
  agentName: string
  agentPhone?: string | null
  title: string
  reference?: string | null
  agentAvatarUrl?: string | null
  /** Royal Decree 79/2025 — broker identity must be transparent to consumers. */
  licenseNumber?: string | null
  licenseExpiryDate?: string | null
}) {
  const t = useTranslations('compliance')
  const tp = useTranslations('properties')
  const initials = typeof agentName === 'string' ? agentName.slice(0, 2).toUpperCase() : 'AG'
  const expired = isLicenceExpired(licenseExpiryDate)
  return (
    <div className="rounded-3xl bg-base-200/80 p-1.5 shadow-soft ring-1 ring-base-content/5">
      <div className="flex flex-col gap-4 rounded-[calc(1.5rem-0.375rem)] border border-base-200 bg-base-100 p-5">
        <div className="flex items-center gap-3.5">
          {agentAvatarUrl ? (
            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl overflow-hidden">
              <img src={agentAvatarUrl} alt={agentName} className="w-full h-full object-cover" />
            </div>
          ) : (
            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-primary/10 font-display text-lg font-bold text-primary">
              {initials}
            </div>
          )}
          <div className="flex min-w-0 flex-col">
            <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
              {tp('listingAdvisor')}
            </span>
            <h3 className="truncate font-display text-base font-bold text-base-content">{agentName}</h3>
            {expired ? (
              <span className="text-xs font-semibold text-error">{t('licenseExpired')}</span>
            ) : (
              <span className="text-xs text-base-content/60">{tp('verifiedLicensedPartner')}</span>
            )}
          </div>
        </div>

        {licenseNumber && (
          <dl className="flex items-baseline justify-between gap-3 rounded-xl bg-base-200/50 px-3 py-2">
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-base-content/60">
              {t('mohupLicense')}
            </dt>
            <dd className="font-mono text-xs font-semibold text-base-content">{licenseNumber}</dd>
          </dl>
        )}

        {agentPhone && (
          <a
            href={`https://api.whatsapp.com/send?phone=${agentPhone.replace(/[^0-9]/g, '')}&text=${encodeURIComponent(
              tp('agentWhatsAppMessage', { agent: agentName, title, ref: reference || '' }),
            )}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-primary btn-sm w-full gap-1.5 rounded-xl text-xs font-semibold"
          >
            <span>{tp('contactWhatsApp')}</span>
            <span>↗</span>
          </a>
        )}
      </div>
    </div>
  )
}
