'use client'

import React, { useId } from 'react'
import Link from 'next/link'
import { useLocale, useTranslations } from 'next-intl'
import { getLocalizedPath } from '@/i18n/path'

export interface ConsentValues {
  /** Mandatory — accepting the privacy notice. */
  privacyAccepted: boolean
  /** Optional — share the lead with the listing agent / developer. */
  shareWithPartners: boolean
  /** Optional — marketing communications. */
  marketingOptIn: boolean
  /** Optional — AI / automated processing of the enquiry. */
  aiProcessingAccepted: boolean
}

export const emptyConsent: ConsentValues = {
  privacyAccepted: false,
  shareWithPartners: false,
  marketingOptIn: false,
  aiProcessingAccepted: false,
}

interface ConsentFieldsProps {
  values: ConsentValues
  onChange: (next: ConsentValues) => void
  /** Show the validation message for the mandatory privacy checkbox. */
  error?: string | null
  /** Render the optional (marketing / AI) rows. Default true. */
  showOptional?: boolean
  /** Render the "share with agent / developer" row. Default true. */
  showShare?: boolean
  /** Render the AI-processing row — only where an AI feature is involved. */
  showAi?: boolean
  /** Compact styling for tight sidebars. */
  dense?: boolean
}

/**
 * PDPL-compliant consent block.
 *
 * - The privacy consent is the only mandatory box, it is unchecked by default
 *   and everything else is opt-in (never pre-ticked).
 * - Labels link to the localised privacy policy / terms so consent is *informed*.
 * - The rendered text carries the same wording that is stored in `consent_logs`,
 *   which is what makes the consent provable after the fact.
 */
export function ConsentFields({
  values,
  onChange,
  error,
  showOptional = true,
  showShare = true,
  showAi = false,
  dense = false,
}: ConsentFieldsProps) {
  const t = useTranslations('consent')
  const locale = useLocale()
  const lpath = (p: string) => getLocalizedPath(locale, p)
  const errorId = useId()

  const set = (patch: Partial<ConsentValues>) => onChange({ ...values, ...patch })

  const rowClass = dense ? 'gap-1.5' : 'gap-2.5'
  const textClass = dense ? 'text-[11px]' : 'text-xs'
  const privacyInvalid = Boolean(error)

  return (
    <div className={`flex flex-col ${rowClass}`}>
      {/* Mandatory */}
      <label className="flex cursor-pointer items-center gap-2">
        <input
          type="checkbox"
          name="privacyAccepted"
          // Deliberately NOT the native `required` attribute. Native constraint
          // validation runs before React's onSubmit, so on any form that does not
          // opt out with `noValidate` it silently blocked submission and rendered an
          // untranslated browser bubble — the styled consent error below never got a
          // chance to appear. The requirement is enforced in JS and exposed to
          // assistive tech via aria-required instead.
          aria-required="true"
          aria-invalid={privacyInvalid}
          aria-describedby={privacyInvalid ? errorId : undefined}
          className={`checkbox checkbox-xs ${privacyInvalid ? 'checkbox-error' : 'checkbox-primary'} mt-0.5`}
          checked={values.privacyAccepted}
          onChange={(e) => set({ privacyAccepted: e.target.checked })}
        />
        <span className={`${textClass} leading-relaxed text-base-content/80`}>
          {t.rich('privacyRequired', {
            privacy: (chunks) => (
              <Link href={lpath('/privacy')} className="link link-primary" target="_blank">
                {chunks}
              </Link>
            ),
            terms: (chunks) => (
              <Link href={lpath('/terms')} className="link link-primary" target="_blank">
                {chunks}
              </Link>
            ),
          })}
          <span className="text-error" aria-hidden="true"> *</span>
        </span>
      </label>
      {privacyInvalid && (
        <p id={errorId} className="field-error" role="alert">
          {error}
        </p>
      )}

      {/* Optional */}
      {showOptional && (
        <p className={`${textClass} text-base-content/50`}>{t('notice')}</p>
      )}

      {showShare && (
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            className="checkbox checkbox-xs checkbox-primary mt-0.5"
            checked={values.shareWithPartners}
            onChange={(e) => set({ shareWithPartners: e.target.checked })}
          />
          <span className={`${textClass} leading-relaxed text-base-content/80`}>
            {t('share')}
          </span>
        </label>
      )}

      {showOptional && (
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            className="checkbox checkbox-xs checkbox-primary mt-0.5"
            checked={values.marketingOptIn}
            onChange={(e) => set({ marketingOptIn: e.target.checked })}
          />
          <span className={`${textClass} leading-relaxed text-base-content/80`}>
            {t('marketing')}
          </span>
        </label>
      )}

      {showAi && (
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            className="checkbox checkbox-xs checkbox-primary mt-0.5"
            checked={values.aiProcessingAccepted}
            onChange={(e) => set({ aiProcessingAccepted: e.target.checked })}
          />
          <span className={`${textClass} leading-relaxed text-base-content/80`}>
            {t('ai')}
          </span>
        </label>
      )}
    </div>
  )
}
