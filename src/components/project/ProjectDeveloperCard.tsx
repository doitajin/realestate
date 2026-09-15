import Link from 'next/link'
import Image from 'next/image'
import React from 'react'
import { FaPhone, FaEnvelope, FaGlobe } from 'react-icons/fa6'
import { useTranslations } from 'next-intl'
import { isLicenceExpired } from '@/lib/licence'

export function ProjectDeveloperCard({
  developerName,
  developerSlug,
  developerLogo,
  developerBio,
  developerPhone,
  developerEmail,
  developerWebsite,
  developerLicenseNumber,
  licenseExpiryDate,
}: {
  developerName: string
  developerSlug?: string | null
  developerLogo?: string | null
  developerBio?: string | null
  developerPhone?: string | null
  developerEmail?: string | null
  developerWebsite?: string | null
  /** Royal Decree 79/2025 — a developer licence is required before development. */
  developerLicenseNumber?: string | null
  licenseExpiryDate?: string | null
}) {
  const t = useTranslations('compliance')
  const tp = useTranslations('projects')
  const initials = developerName.slice(0, 2).toUpperCase()
  return (
    <div className="rounded-3xl bg-base-200/80 p-1.5 shadow-soft ring-1 ring-base-content/5">
      <div className="flex flex-col gap-4 rounded-[calc(1.5rem-0.375rem)] border border-base-200 bg-base-100 p-5">
        <div className="flex items-center gap-3.5">
          {developerLogo ? (
            <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-base-300 bg-base-200 p-1">
              <Image src={developerLogo} alt={developerName} width={56} height={56} className="h-full w-full object-contain" />
            </div>
          ) : (
            <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-primary/10 font-display text-xl font-bold text-primary">
              {initials}
            </div>
          )}

          <div className="flex min-w-0 flex-col">
            <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
              {tp('masterDeveloper')}
            </span>
            {developerSlug ? (
              <Link
                href={`/developers/${developerSlug}`}
                className="truncate font-display text-base font-bold text-base-content transition-colors hover:text-primary"
              >
                {developerName}
              </Link>
            ) : (
              <h3 className="truncate font-display text-base font-bold text-base-content">{developerName}</h3>
            )}
            <span className="text-xs text-base-content/60">{tp('verifiedDeveloperPartner')}</span>
          </div>
        </div>

        {developerBio && (
          <p className="line-clamp-3 text-xs leading-relaxed text-base-content/70">{developerBio}</p>
        )}

        {developerLicenseNumber && (
          <dl className="flex items-baseline justify-between gap-3 rounded-xl bg-base-200/50 px-3 py-2">
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-base-content/60">
              {t('developerLicense')}
            </dt>
            <dd className="font-mono text-xs font-semibold text-base-content">
              {developerLicenseNumber}
              {isLicenceExpired(licenseExpiryDate) && (
                <span className="ml-2 badge badge-xs text-error">{t('licenseExpired')}</span>
              )}
            </dd>
          </dl>
        )}

        <div className="flex flex-col gap-2 border-t border-base-200 pt-2 text-xs">
          {developerPhone && (
            <a
              href={`tel:${developerPhone}`}
              className="flex items-center gap-2 text-base-content/80 transition-colors hover:text-primary"
            >
              <FaPhone className="text-xs text-primary" />
              <span>{developerPhone}</span>
            </a>
          )}
          {developerEmail && (
            <a
              href={`mailto:${developerEmail}`}
              className="flex items-center gap-2 text-base-content/80 transition-colors hover:text-primary"
            >
              <FaEnvelope className="text-xs text-primary" />
              <span>{developerEmail}</span>
            </a>
          )}
          {developerWebsite && (
            <a
              href={developerWebsite.startsWith('http') ? developerWebsite : `https://${developerWebsite}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 text-base-content/80 transition-colors hover:text-primary"
            >
              <FaGlobe className="text-xs text-primary" />
              <span>{tp('visitDeveloperWebsite')} ↗</span>
            </a>
          )}
        </div>

        {developerSlug && (
          <Link
            href={`/developers/${developerSlug}`}
            className="btn btn-outline btn-sm mt-1 w-full rounded-xl text-xs font-semibold"
          >
            {tp('viewDeveloperPortfolio')}
          </Link>
        )}
      </div>
    </div>
  )
}
