// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { localizePath, isSiteLocale, SITE_LOCALES } from '@/lib/seoPath'

describe('localizePath', () => {
  it('adds the locale prefix to an unprefixed path', () => {
    expect(localizePath('/properties/villa', 'en')).toBe('/en/properties/villa')
    expect(localizePath('/properties/villa', 'ar')).toBe('/ar/properties/villa')
  })

  it('never emits an unprefixed canonical (localePrefix is always)', () => {
    // A bare path is only a 302 redirect, so it must not reach a canonical tag.
    expect(localizePath('/about', 'en')).not.toBe('/about')
  })

  it('maps the site root to the locale root without a trailing slash', () => {
    expect(localizePath('/', 'en')).toBe('/en')
    expect(localizePath('/', 'ar')).toBe('/ar')
  })

  it('swaps an existing prefix instead of doubling it', () => {
    expect(localizePath('/en/properties/villa', 'ar')).toBe('/ar/properties/villa')
    expect(localizePath('/ar/properties/villa', 'en')).toBe('/en/properties/villa')
  })

  it('is idempotent for the same locale', () => {
    expect(localizePath('/en/about', 'en')).toBe('/en/about')
  })

  it('does not mistake a look-alike first segment for a locale', () => {
    // "endpoints" starts with "en" but is not a locale segment.
    expect(localizePath('/endpoints/x', 'ar')).toBe('/ar/endpoints/x')
  })

  it('tolerates a missing leading slash', () => {
    expect(localizePath('about', 'en')).toBe('/en/about')
  })

  it('falls back to English for an unknown locale', () => {
    expect(localizePath('/about', 'fr')).toBe('/en/about')
  })

  it('returns undefined when there is no path', () => {
    expect(localizePath(undefined, 'en')).toBeUndefined()
    expect(localizePath('', 'en')).toBeUndefined()
  })
})

describe('isSiteLocale', () => {
  it('accepts only the configured locales', () => {
    expect(SITE_LOCALES).toEqual(['en', 'ar'])
    expect(isSiteLocale('en')).toBe(true)
    expect(isSiteLocale('ar')).toBe(true)
    expect(isSiteLocale('fr')).toBe(false)
  })
})
