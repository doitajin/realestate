'use client'

import { useLocale, useTranslation } from '@payloadcms/ui'
import { useSearchParams } from 'next/navigation'
import { useEffect, type ReactNode } from 'react'

const supportedLanguages = new Set(['en', 'ar'])

/**
 * Keeps Payload's Admin interface language aligned with the content locale
 * selected in a document's localization control. It only reacts to an
 * explicit `?locale=` selection, so normal Admin navigation preserves the
 * user's chosen interface language.
 */
export function LocaleLanguageSynchronizer({ children }: { children?: ReactNode }) {
  const locale = useLocale()
  const { i18n, switchLanguage } = useTranslation()
  const searchParams = useSearchParams()
  const selectedLocale = searchParams.get('locale')

  useEffect(() => {
    const localeCode = locale?.code

    if (
      !selectedLocale ||
      selectedLocale !== localeCode ||
      !supportedLanguages.has(localeCode) ||
      i18n.language === localeCode ||
      !switchLanguage
    ) {
      return
    }

    void switchLanguage(localeCode as 'en' | 'ar')
  }, [i18n.language, locale?.code, selectedLocale, switchLanguage])

  return children
}
