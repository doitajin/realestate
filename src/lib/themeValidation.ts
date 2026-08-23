/**
 * Backend-driven theme validation.
 *
 * Pure, dependency-free validators used by:
 *  - `src/globals/SiteSettings.ts` `beforeChange` hook (enforces brand rules on save)
 *  - `tests/int/themeValidation.int.spec.ts` (no DB needed)
 *
 * Guardrails (from design skills + product spec):
 *  - colors must be valid hex
 *  - primary accent saturation <= 80% (no neon)
 *  - primary accent must NOT be in the AI-purple / violet band (270°-290°)
 *  - radii locked to the 8/12/16px scale (0.5 / 0.75 / 1rem)
 */

export const HEX_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/

export const RADIUS_SCALE = ['0.5rem', '0.75rem', '1rem'] as const

export const DEFAULT_THEME = {
  primary: '#146356',
  primaryDark: '#0f4d42',
  primaryLight: '#1f8473',
  primaryContent: '#ffffff',
  base100: '#ffffff',
  base200: '#f5f7f7',
  base300: '#e7ecec',
  baseContent: '#1b2227',
  success: '#12815a',
  warning: '#b45309',
  error: '#b42318',
  info: '#1f6feb',
  radiusField: '0.5rem',
  radiusCard: '0.75rem',
  radiusSelector: '0.5rem',
  sizeSelector: '0.45rem',
  sizeField: '0.45rem',
  borderWidth: '1px',
  depth: '1',
  noise: '0',
  fontDisplay: "'Google Sans', ui-sans-serif, system-ui, sans-serif",
  fontBody: "'Noto Sans', ui-sans-serif, system-ui, sans-serif",
} as const

export type ThemeValues = Partial<Record<keyof typeof DEFAULT_THEME, string>>

function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace('#', '')
  if (h.length === 3)
    h = h
      .split('')
      .map((c) => c + c)
      .join('')
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}

export function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min
  let h = 0
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h *= 60
    if (h < 0) h += 360
  }
  const l = (max + min) / 2
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1))
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) }
}

/**
 * Validate a single theme field. Returns an error message or null if valid.
 * Absent/empty values are allowed (they fall back to defaults).
 */
export function validateThemeField(name: string, value: unknown): string | null {
  if (value === undefined || value === null || value === '') return null

  const isColor =
    name !== 'radiusField' &&
    name !== 'radiusCard' &&
    name !== 'radiusSelector' &&
    name !== 'sizeSelector' &&
    name !== 'sizeField' &&
    name !== 'borderWidth' &&
    name !== 'depth' &&
    name !== 'noise' &&
    name !== 'fontDisplay' &&
    name !== 'fontBody'
  const isRadius = name === 'radiusField' || name === 'radiusCard' || name === 'radiusSelector'
  const isSize = name === 'sizeSelector' || name === 'sizeField'

  if (isColor) {
    if (typeof value !== 'string' || !HEX_RE.test(value))
      return `${name} must be a hex color (e.g. #146356).`
    if (
      name === 'primary' ||
      name === 'primaryDark' ||
      name === 'primaryLight' ||
      name === 'primaryContent'
    ) {
      const { h, s } = hexToHsl(value)
      if (s > 80)
        return `${name} is too saturated (max 80%). Pick a more muted green.`
      // AI-purple / violet band — reject for the brand accent.
      if (
        (name === 'primary' || name === 'primaryDark' || name === 'primaryLight') &&
        h >= 270 &&
        h <= 290
      )
        return `${name} is in the AI-purple band and not allowed.`
    }
    return null
  }

  if (isRadius) {
    if (typeof value !== 'string' || !(RADIUS_SCALE as readonly string[]).includes(value))
      return `${name} must be one of ${RADIUS_SCALE.join(', ')} (8/12/16px scale).`
    return null
  }

  if (isSize) {
    // Clamp size-related tokens between 0.1875rem (3px) and 0.3125rem (5px)
    if (typeof value !== 'string') return `${name} must be a string.`
    const val = parseFloat(value)
    if (isNaN(val) || val < 0.1875 || val > 0.3125)
      return `${name} must be between 0.1875rem (3px) and 0.3125rem (5px).`
    return null
  }

  if (name === 'depth' || name === 'noise') {
    if (typeof value !== 'string' || (value !== '0' && value !== '1'))
      return `${name} must be '0' or '1'.`
    return null
  }

  // font stacks: just require a non-empty string
  if (typeof value !== 'string' || value.trim().length === 0)
    return `${name} must be a non-empty font stack.`
  return null
}

/**
 * Validate a full theme object. Throws an Error with a joined message if any
 * field fails — compatible with Payload `beforeChange` throwing ValidationError.
 */
export function validateTheme(theme: ThemeValues | null | undefined): void {
  if (!theme) return
  const errors: string[] = []
  for (const [key, value] of Object.entries(theme)) {
    const err = validateThemeField(key, value)
    if (err) errors.push(err)
  }
  if (errors.length) throw new Error(`Theme invalid: ${errors.join(' ')}`)
}
