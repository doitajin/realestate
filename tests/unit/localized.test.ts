import { describe, expect, it } from 'vitest'
import { localizedText, parseLocalizedJson, pickLocalized } from '@/i18n/localized'
import { localizedValue, localizedValueFor } from '@/lib/savedSearch'
import { toListingAssistantContext, toPublicProperty } from '@/lib/publicDto'

/**
 * Payload's local API coerces an *object* written to a `localized` field into a
 * JSON string, and that string lands verbatim in whichever locale row was
 * written — e.g. `{ name: { en: 'Al Mouj' } }` with no `locale` stores
 * `'{"en":"Al Mouj"}'` in the `en` row. Every reader then receives a string, not
 * `{ en, ar }`, so a resolver that only special-cases objects hands raw JSON to
 * the UI. These tests pin the unwrap that stops that leak.
 */

const CORRUPT_EN = '{"en":"Loc it-rev-1789633084031"}'
const CORRUPT_BOTH = '{"en":"Al Mouj","ar":"الموج"}'

describe('parseLocalizedJson', () => {
  it('unwraps a stringified localized object', () => {
    expect(parseLocalizedJson(CORRUPT_EN)).toEqual({ en: 'Loc it-rev-1789633084031' })
    expect(parseLocalizedJson(CORRUPT_BOTH)).toEqual({ en: 'Al Mouj', ar: 'الموج' })
  })

  it('tolerates surrounding whitespace', () => {
    expect(parseLocalizedJson(`  ${CORRUPT_EN}  `)).toEqual({ en: 'Loc it-rev-1789633084031' })
  })

  it('leaves ordinary prose untouched, even when it starts with a brace', () => {
    expect(parseLocalizedJson('{not json}')).toBeUndefined()
    expect(parseLocalizedJson('{"hello":"world"}')).toBeUndefined()
    expect(parseLocalizedJson('{"en":"ok","note":"x"}')).toBeUndefined()
    expect(parseLocalizedJson('{"en":1}')).toBeUndefined()
    expect(parseLocalizedJson('{"en":""}')).toEqual({ en: '' })
    expect(parseLocalizedJson('Al Mouj')).toBeUndefined()
    expect(parseLocalizedJson('')).toBeUndefined()
  })

  it('rejects JSON that is not an object', () => {
    expect(parseLocalizedJson('["en","ar"]')).toBeUndefined()
    expect(parseLocalizedJson('"en"')).toBeUndefined()
    expect(parseLocalizedJson('{}')).toBeUndefined()
  })
})

describe('pickLocalized', () => {
  it('resolves a stringified value as the object it was meant to be', () => {
    expect(pickLocalized(CORRUPT_EN, 'en')).toBe('Loc it-rev-1789633084031')
    expect(pickLocalized(CORRUPT_EN, 'ar')).toBe('Loc it-rev-1789633084031')
    expect(pickLocalized(CORRUPT_BOTH, 'ar')).toBe('الموج')
    expect(pickLocalized(CORRUPT_BOTH, 'en')).toBe('Al Mouj')
  })

  it('still passes plain strings and real locale maps through', () => {
    expect(pickLocalized('Al Mouj', 'ar')).toBe('Al Mouj')
    expect(pickLocalized({ en: 'Al Mouj', ar: 'الموج' }, 'ar')).toBe('الموج')
    expect(pickLocalized(null, 'en')).toBe('')
    expect(pickLocalized({ en: '' }, 'en')).toBe('')
  })
})

describe('localizedText', () => {
  it('collapses a stringified value to its readable text', () => {
    expect(localizedText(CORRUPT_EN)).toBe('Loc it-rev-1789633084031')
    expect(localizedText(CORRUPT_BOTH)).toBe('Al Mouj')
  })

  it('collapses the plain shapes', () => {
    expect(localizedText('Al Mouj')).toBe('Al Mouj')
    expect(localizedText({ en: 'Al Mouj', ar: 'الموج' })).toBe('Al Mouj')
    expect(localizedText({ ar: 'الموج' })).toBe('الموج')
    expect(localizedText(7)).toBe('7')
    expect(localizedText(null)).toBe('')
    expect(localizedText(undefined)).toBe('')
  })
})

describe('savedSearch resolvers', () => {
  it('localizedValue unwraps before collapsing to a single string', () => {
    expect(localizedValue(CORRUPT_EN)).toBe('Loc it-rev-1789633084031')
    expect(localizedValue(CORRUPT_BOTH)).toBe('Al Mouj')
  })

  it('localizedValueFor stays per-locale and never substitutes across locales', () => {
    expect(localizedValueFor(CORRUPT_BOTH, 'ar')).toBe('الموج')
    expect(localizedValueFor(CORRUPT_BOTH, 'en')).toBe('Al Mouj')
    // The corrupted row only carries `en`; the caller must supply its own fallback.
    expect(localizedValueFor(CORRUPT_EN, 'ar')).toBeUndefined()
  })
})

describe('DTO boundaries', () => {
  it('publicFields normalizes a corrupted localized field back to a locale map', () => {
    const dto = toPublicProperty({ id: 1, slug: 's', title: CORRUPT_BOTH, reference: 'R-1' })
    expect(dto.title).toEqual({ en: 'Al Mouj', ar: 'الموج' })
    // A genuinely non-localized string must survive untouched.
    expect(dto.reference).toBe('R-1')
  })

  it('the listing-assistant context never carries raw JSON', () => {
    const ctx = toListingAssistantContext(
      {
        slug: 's',
        title: CORRUPT_EN,
        location: { id: 4, name: CORRUPT_EN },
        propertyType: { id: 5, name: CORRUPT_EN },
      },
      'Title',
    )
    expect(ctx.location).toBe('Loc it-rev-1789633084031')
    expect(ctx.type).toBe('Loc it-rev-1789633084031')
    expect(JSON.stringify(ctx)).not.toContain('{"en"')
  })
})
