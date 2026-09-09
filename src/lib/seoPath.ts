/**
 * Locale-prefixed URL helpers for SEO output.
 *
 * Kept free of Payload/Next imports so it stays unit-testable in isolation
 * (`npm run test:unit` runs without a database).
 */

/** Locales the public site is served under (mirrors `i18n/routing.ts`). */
export const SITE_LOCALES = ['en', 'ar'] as const

export type SiteLocale = (typeof SITE_LOCALES)[number]

export function isSiteLocale(value: string): value is SiteLocale {
  return (SITE_LOCALES as readonly string[]).includes(value)
}

/**
 * Force a site path under a locale prefix. The app runs with
 * `localePrefix: 'always'`, so an unprefixed `/properties/foo` only
 * 302-redirects and is never a valid canonical target.
 *
 * Idempotent and swappable: re-running it on `/en/…` for another locale
 * replaces the prefix instead of doubling it.
 */
export function localizePath(
  path: string | undefined,
  locale: string,
): string | undefined {
  if (!path) return undefined
  const target = isSiteLocale(locale) ? locale : 'en'
  const trimmed = path.startsWith('/') ? path : `/${path}`
  const [, first = '', ...rest] = trimmed.split('/')
  const tail = isSiteLocale(first) ? `/${rest.join('/')}` : trimmed
  return tail === '/' ? `/${target}` : `/${target}${tail}`
}
