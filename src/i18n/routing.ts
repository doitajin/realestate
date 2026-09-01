import { defineRouting } from 'next-intl/routing'

export const routing = defineRouting({
  locales: ['en', 'ar'],
  defaultLocale: 'en',
  localePrefix: 'always',
})

export type AppLocale = (typeof routing.locales)[number]

export const RTL_LOCALES = new Set<AppLocale>(['ar'])

export function getDir(locale: string): 'ltr' | 'rtl' {
  return RTL_LOCALES.has(locale as AppLocale) ? 'rtl' : 'ltr'
}

export function isRtl(locale: string): boolean {
  return getDir(locale) === 'rtl'
}

export const LOCALE_LABELS: Record<AppLocale, string> = {
  en: 'English',
  ar: 'العربية',
}