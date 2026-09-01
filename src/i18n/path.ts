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