import { hasLocale } from 'next-intl'
import { getLocale, getTranslations } from 'next-intl/server'
import { routing } from './routing'

/**
 * Resolves `common.loading` for a route-level `loading.tsx`.
 *
 * `loading.tsx` is a pure Suspense fallback — Next.js does NOT pass it any
 * props (no `params`, no `searchParams`). The locale therefore cannot be read
 * from the route; instead we read the request-scoped locale via `getLocale()`,
 * which the next-intl plugin establishes from the URL for every request
 * (and which works even while the `[locale]` layout's children are suspended).
 *
 * `getTranslations({ locale })` throws on an unknown locale. The layout calls
 * `notFound()` for those, but the boundary may render first, so the locale is
 * validated here and `undefined` is returned rather than thrown.
 *
 * Never fall back to an English literal: an unlabelled skeleton is
 * `aria-busy` only, whereas a hardcoded string would reach `/ar`.
 */
export async function getLoadingLabel(): Promise<string | undefined> {
  const locale = await getLocale()
  if (!hasLocale(routing.locales, locale)) return undefined
  const t = await getTranslations({ locale, namespace: 'common' })
  return t('loading')
}
