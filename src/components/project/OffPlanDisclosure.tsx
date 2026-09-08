import React from 'react'
import { useTranslations } from 'next-intl'

/**
 * Off-plan buyer protection notice (Royal Decree 79/2025).
 *
 * Off-plan units may only be sold through a registered escrow account and the
 * project must be registered with the Ministry of Housing and Urban Planning.
 * The disclaimer is mandatory; the account identifiers are rendered only when
 * the requesting user is entitled to read them (field-level access control
 * strips `escrowAccountNumber` for guests).
 */
export function OffPlanDisclosure({
  escrowBank,
  escrowAccountNumber,
  mohupRegistrationNumber,
  developerLicenseNumber,
}: {
  escrowBank?: string | null
  escrowAccountNumber?: string | null
  mohupRegistrationNumber?: string | null
  developerLicenseNumber?: string | null
}) {
  const t = useTranslations('compliance')

  const rows: Array<{ label: string; value: string }> = []
  if (developerLicenseNumber) rows.push({ label: t('developerLicense'), value: developerLicenseNumber })
  if (mohupRegistrationNumber) rows.push({ label: t('mohupRegistration'), value: mohupRegistrationNumber })
  if (escrowBank) rows.push({ label: t('escrowLabel'), value: escrowBank })
  if (escrowAccountNumber) rows.push({ label: t('escrowLabel'), value: escrowAccountNumber })

  return (
    <section
      role="note"
      className="rounded-2xl border border-warning/40 bg-warning/10 p-4 sm:p-5"
      aria-label={t('offPlanTitle')}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-warning/20 text-warning"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 9v4" />
            <path d="M12 17h.01" />
            <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
          </svg>
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-bold text-base-content">{t('offPlanTitle')}</h2>
          <p className="mt-1 text-xs leading-relaxed text-base-content/75">
            {t('offPlanDisclaimer')}
          </p>

          {rows.length > 0 && (
            <dl className="mt-3 grid gap-1.5 sm:grid-cols-2">
              {rows.map((row, index) => (
                <div
                  key={`${row.label}-${index}`}
                  className="flex items-baseline justify-between gap-3 rounded-xl bg-base-100/70 px-3 py-2"
                >
                  <dt className="text-[11px] font-semibold uppercase tracking-wide text-base-content/60">
                    {row.label}
                  </dt>
                  <dd className="font-mono text-xs font-semibold text-base-content">{row.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </section>
  )
}
