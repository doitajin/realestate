import { describe, it, expect } from 'vitest'
import {
  validateTheme,
  validateThemeField,
  hexToHsl,
  HEX_RE,
  RADIUS_SCALE,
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
    // #00ff00 green is 100% saturation
    expect(validateThemeField('primary', '#00ff00')).toMatch(/saturat/i)
  })

  it('rejects AI-purple / violet band on the accent', () => {
    // ~280° hue
    expect(validateThemeField('primary', '#8a2be2')).toMatch(/purple/i)
  })

  it('allows a muted non-purple accent (forest green)', () => {
    expect(validateThemeField('primary', '#1f6b3f')).toBeNull()
  })

  it('rejects radii off the 8/12/16px scale', () => {
    expect(validateThemeField('radiusField', '2rem')).toMatch(/0.5rem|0.75rem|1rem/)
    expect(validateThemeField('radiusCard', '1.5rem')).toMatch(/0.5rem|0.75rem|1rem/)
  })

  it('accepts on-scale radii', () => {
    expect(validateThemeField('radiusField', '0.5rem')).toBeNull()
    expect(validateThemeField('radiusCard', '0.75rem')).toBeNull()
  })

  it('throws an aggregated error on a bad theme object', () => {
    expect(() =>
      validateTheme({ primary: '#00ff00', radiusField: '2rem' }),
    ).toThrow(/Theme invalid/)
  })

  it('hexToHsl computes hue/sat/lum correctly', () => {
    const green = hexToHsl('#146356')
    expect(green.h).toBeGreaterThan(150)
    expect(green.h).toBeLessThan(180)
    expect(green.s).toBeLessThanOrEqual(80)
    // white
    expect(hexToHsl('#ffffff').l).toBe(100)
    // black
    expect(hexToHsl('#000000').l).toBe(0)
  })

  it('HEX_RE matches 3 and 6 digit hex', () => {
    expect(HEX_RE.test('#abc')).toBe(true)
    expect(HEX_RE.test('#146356')).toBe(true)
    expect(HEX_RE.test('146356')).toBe(false)
  })

  it('RADIUS_SCALE is the 8/12/16px lock', () => {
    expect(RADIUS_SCALE).toEqual(['0.5rem', '0.75rem', '1rem'])
  })
})
