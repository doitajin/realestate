import React from 'react'
import { useTranslations } from 'next-intl'
import { Mail, MessageCircle, Phone, ShieldCheck } from 'lucide-react'
import { isLicenceExpired } from '@/lib/licence'

export function AssignedAgentCard({
  agentName,
  agentPhone,
  agentEmail,
  title,
  reference,
  agentAvatarUrl,
  licenseNumber,
  licenseExpiryDate,
}: {
  agentName: string
  agentPhone?: string | null
  agentEmail?: string | null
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
  const cleanPhone = agentPhone ? agentPhone.replace(/[^0-9+]/g, '') : ''
  const whatsappDigits = agentPhone ? agentPhone.replace(/[^0-9]/g, '') : ''

  return (
    <div className="rounded-xl bg-base-200/80 p-1.5 shadow-soft ring-1 ring-base-content/5">
      <div className="flex flex-col gap-4 rounded-[calc(1.5rem-0.375rem)] border border-base-200 bg-base-100 p-5">
        <div className="flex items-center gap-3.5">
          {agentAvatarUrl ? (
            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-base-200">
              <img
                src={agentAvatarUrl}
                alt={agentName}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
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
              <span className="inline-flex items-center gap-1 text-xs text-base-content/60">
                <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                <span>{tp('verifiedLicensedPartner')}</span>
              </span>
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

        {(agentPhone || agentEmail) && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {agentPhone && (
              <a
                href={`tel:${cleanPhone}`}
                className="btn btn-outline btn-sm gap-1.5 rounded-xl border-base-300 text-xs font-semibold hover:border-primary hover:bg-primary/5 hover:text-primary"
              >
                <Phone className="h-3.5 w-3.5" />
                <span>{tp('callAdvisor')}</span>
              </a>
            )}
            {whatsappDigits && (
              <a
                href={`https://api.whatsapp.com/send?phone=${whatsappDigits}&text=${encodeURIComponent(
                  tp('agentWhatsAppMessage', { agent: agentName, title, ref: reference || '' }),
                )}`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-primary btn-sm gap-1.5 rounded-xl text-xs font-semibold"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>{tp('whatsappShort')}</span>
              </a>
            )}
            {agentEmail && (
              <a
                href={`mailto:${agentEmail}?subject=${encodeURIComponent(
                  reference ? `${title} (${reference})` : title,
                )}`}
                className="btn btn-outline btn-sm gap-1.5 rounded-xl border-base-300 text-xs font-semibold hover:border-primary hover:bg-primary/5 hover:text-primary"
              >
                <Mail className="h-3.5 w-3.5" />
                <span>{tp('emailAdvisor')}</span>
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
