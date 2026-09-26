import type { AppLocale } from './routing'

export function getLocalizedPath(locale: string, path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`
  return `/${locale}${cleanPath === '/' ? '' : cleanPath}`
}

export function stripLocale(pathname: string, locales: readonly AppLocale[]): string {
  const segments = pathname.split('/').filter(Boolean)
  if ((locales as readonly string[]).includes(segments[0])) {
    segments.shift()
  }
  return '/' + segments.join('/')
}

/**
 * True for a single listing's detail page (`/{locale}/properties/{slug}`, any
 * locale). The global floating AI concierge is suppressed there because that
 * route renders its own listing-scoped assistant in the sidebar, and the
 * floating button would cover it.
 *
 * The `/properties` index and `/properties/search` are NOT detail pages — they
 * keep the global widget. Server-only: reads `headers()`.
 */
export async function isPropertyDetailRoute(): Promise<boolean> {
  const { headers } = await import('next/headers')
  const pathname = (await headers()).get('x-pathname') ?? ''
  return /^\/[^/]+\/properties\/[^/]+\/?$/.test(pathname)
}