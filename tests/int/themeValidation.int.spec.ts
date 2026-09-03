import { describe, it, expect } from 'vitest'
import {
  validateTheme,
  validateThemeField,
  hexToHsl,
  HEX_RE,
  DEFAULT_THEME,
} from '@/lib/themeValidation'

describe('themeValidation', () => {
  it('accepts the default theme (pine/emerald green)', () => {
    expect(() => validateTheme(DEFAULT_THEME)).not.toThrow()
  })

  it('accepts absent/empty values (fallback to defaults)', () => {
    expect(validateThemeField('primary', '')).toBeNull()
    expect(validateThemeField('primary', undefined)).toBeNull()
    expect(validateThemeField('base100', null)).toBeNull()
  })

  it('rejects non-hex colors', () => {
    expect(validateThemeField('primary', 'not-a-color')).toMatch(/hex/i)
    expect(validateThemeField('base100', '#12')).toMatch(/hex/i)
  })

  it('rejects oversaturated (>80%) accents', () => {
    expect(validateThemeField('primary', '#00ff00')).toMatch(/saturat/i)
  })

  it('rejects AI-purple / violet band on the accent', () => {
    expect(validateThemeField('primary', '#8a2be2')).toMatch(/purple/i)
  })

  it('allows a muted non-purple accent (forest green)', () => {
    expect(validateThemeField('primary', '#1f6b3f')).toBeNull()
  })

  it('hexToHsl computes hue/sat/lum correctly', () => {
    const green = hexToHsl('#146356')
    expect(green.h).toBeGreaterThan(150)
    expect(green.h).toBeLessThan(180)
    expect(green.s).toBeLessThanOrEqual(80)
    expect(hexToHsl('#ffffff').l).toBe(100)
    expect(hexToHsl('#000000').l).toBe(0)
  })

  it('HEX_RE matches 3 and 6 digit hex', () => {
    expect(HEX_RE.test('#abc')).toBe(true)
    expect(HEX_RE.test('#146356')).toBe(true)
    expect(HEX_RE.test('146356')).toBe(false)
  })
})
