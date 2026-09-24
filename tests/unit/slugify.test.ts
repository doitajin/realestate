import { describe, expect, it } from 'vitest'
import { slugify, slugifyLocale } from '@/lib/format'

/**
 * `slugify` is ASCII-only: it keeps `[a-z0-9]` and drops everything else, so it
 * returns an **empty string** for a purely Arabic title. That is not a bug to be
 * fixed in place — the ASCII contract is relied on elsewhere and is pinned
 * below. `slugifyLocale` is the locale-aware sibling: on `ar` it keeps Arabic
 * letters so `/ar/properties/فيلا-فاخره-في-الموج` stays readable and carries the
 * Arabic keywords instead of collapsing to `''`.
 *
 * The folding rules are correctness, not cosmetics. `أ`/`ا`, `ة`/`ه` and
 * `ى`/`ي` are interchangeable in everyday Arabic typing, so without folding the
 * same listing gets two different URLs depending on who typed the title — broken
 * links and duplicate pages. The equivalence cases below are the point of the
 * function; the rest is normalisation hygiene.
 */

describe('slugify — the ASCII contract', () => {
  it('slugifies latin text', () => {
    expect(slugify('Luxury Villa')).toBe('luxury-villa')
    expect(slugify('Al Mouj 2026')).toBe('al-mouj-2026')
  })

  it('strips diacritics via NFKD rather than dropping the letter', () => {
    expect(slugify('Café Résidence')).toBe('cafe-residence')
  })

  it('collapses and trims separators', () => {
    expect(slugify('  --x--  ')).toBe('x')
    expect(slugify('a   b')).toBe('a-b')
  })

  it('returns an empty string for Arabic — the reason slugifyLocale exists', () => {
    expect(slugify('فيلا')).toBe('')
    expect(slugify('فيلا فاخرة')).toBe('')
  })
})

describe('slugifyLocale — non-arabic locales delegate to slugify', () => {
  it('is byte-identical to slugify for en', () => {
    expect(slugifyLocale('Luxury Villa', 'en')).toBe(slugify('Luxury Villa'))
    expect(slugifyLocale('Café Résidence', 'en')).toBe('cafe-residence')
  })

  it('delegates for any locale that is not exactly "ar"', () => {
    expect(slugifyLocale('Luxury Villa', 'fr')).toBe('luxury-villa')
    expect(slugifyLocale('Luxury Villa', 'AR')).toBe('luxury-villa')
    expect(slugifyLocale('فيلا فاخرة', 'en')).toBe('')
  })
})

describe('slugifyLocale — Arabic keeps its letters', () => {
  it('produces an Arabic slug instead of an empty string', () => {
    expect(slugifyLocale('فيلا فاخرة', 'ar')).toBe('فيلا-فاخره')
  })

  it('keeps both halves of a mixed Arabic/latin title', () => {
    expect(slugifyLocale('Luxury Villa فيلا فاخرة', 'ar')).toBe('luxury-villa-فيلا-فاخره')
  })

  it('collapses punctuation into single separators and trims the ends', () => {
    expect(slugifyLocale('فيلا، فاخرة! (الموج)', 'ar')).toBe('فيلا-فاخره-الموج')
    expect(slugifyLocale('  فيلا  ', 'ar')).toBe('فيلا')
  })

  it('returns an empty string only for genuinely empty input', () => {
    expect(slugifyLocale('', 'ar')).toBe('')
    expect(slugifyLocale('   ', 'ar')).toBe('')
  })
})

describe('slugifyLocale — letter folding (the equivalence that matters)', () => {
  it('folds alef forms: آ أ إ ٱ → ا', () => {
    expect(slugifyLocale('أرض للبيع', 'ar')).toBe('ارض-للبيع')
    expect(slugifyLocale('أرض للبيع', 'ar')).toBe(slugifyLocale('ارض للبيع', 'ar'))
  })

  it('folds ta marbuta: ة → ه', () => {
    expect(slugifyLocale('شقة', 'ar')).toBe('شقه')
    expect(slugifyLocale('شقة', 'ar')).toBe(slugifyLocale('شقه', 'ar'))
  })

  it('folds alef maqsura: ى → ي', () => {
    expect(slugifyLocale('مقهى', 'ar')).toBe('مقهي')
    expect(slugifyLocale('مقهى', 'ar')).toBe(slugifyLocale('مقهي', 'ar'))
  })

  it('strips in-word marks: tashkeel and tatweel', () => {
    expect(slugifyLocale('فِيلَّا', 'ar')).toBe('فيلا')
    expect(slugifyLocale('فيـــلا', 'ar')).toBe('فيلا')
  })

  it('folds Arabic presentation forms to their base letters via NFKC', () => {
    // ARABIC LETTER FEH ISOLATED FORM etc. — what a PDF or Word paste produces.
    expect(slugifyLocale('ﻓﻴﻼ', 'ar')).toBe('فيلا')
  })
})

describe('slugifyLocale — digits and length', () => {
  it('converts Arabic-Indic digits to ASCII', () => {
    expect(slugifyLocale('شقة ٣ غرف', 'ar')).toBe('شقه-3-غرف')
  })

  it('converts extended Arabic-Indic digits to ASCII', () => {
    expect(slugifyLocale('وحدات ۱۲۳', 'ar')).toBe('وحدات-123')
  })

  it('caps the result at 280 characters, matching slugify', () => {
    const out = slugifyLocale('ا'.repeat(400), 'ar')
    expect(out).toHaveLength(280)
    expect(slugify('a'.repeat(400))).toHaveLength(280)
  })
})

describe('slugifyLocale — stability', () => {
  it('is idempotent', () => {
    const once = slugifyLocale('فيلا فاخرة في الموج', 'ar')
    expect(slugifyLocale(once, 'ar')).toBe(once)
  })

  it('is deterministic across calls', () => {
    expect(slugifyLocale('فيلا فاخرة', 'ar')).toBe(slugifyLocale('فيلا فاخرة', 'ar'))
  })
})
