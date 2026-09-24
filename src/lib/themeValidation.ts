/**
 * Backend-driven theme validation.
 *
 * Pure, dependency-free validators used by:
 *  - `src/globals/SiteSettings/index.ts` `beforeChange` hook (enforces brand rules on save)
 *  - `tests/int/themeValidation.int.spec.ts` (no DB needed)
 *
 * Guardrails (from design skills + product spec):
 *  - colors must be valid hex
 *  - primary accent saturation <= 80% (no neon)
 *  - primary accent must NOT be in the AI-purple / violet band (270°-290°)
 */

export const HEX_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/

export const DEFAULT_THEME = {
  primary: '#146356',
  primaryDark: '#0f4d42',
  primaryLight: '#1f8473',
  primaryContent: '#ffffff',
  secondary: '#1f8473',
  secondaryContent: '#ffffff',
  accent: '#146356',
  accentContent: '#ffffff',
  neutral: '#1b2127',
  neutralContent: '#ffffff',
  base100: '#ffffff',
  base200: '#f5f7f7',
  base300: '#e7ecec',
  baseContent: '#1b2227',
  success: '#12815a',
  successContent: '#ffffff',
  warning: '#b45309',
  warningContent: '#ffffff',
  error: '#b42318',
  errorContent: '#ffffff',
  info: '#1f6feb',
  infoContent: '#ffffff',

  fontDisplay: "'Google Sans', ui-sans-serif, system-ui, sans-serif",
  fontBody: "'Noto Sans', ui-sans-serif, system-ui, sans-serif",
} as const

/**
 * Static dark-theme defaults (mirror the `:root[data-theme='dark']` block in
 * globals.css). Used when the operator leaves a `dark*` CMS field empty.
 */
export const DARK_THEME_DEFAULTS = {
  darkBase100: '#0e1416',
  darkBase200: '#162023',
  darkBase300: '#1d282c',
  darkBaseContent: '#e2e8f0',
  darkPrimary: '#19b3a6',
  darkPrimaryContent: '#05201d',
  darkSecondary: '#1f8473',
  darkSecondaryContent: '#eafffb',
  darkAccent: '#19b3a6',
  darkAccentContent: '#05201d',
  darkNeutral: '#1b2127',
  darkNeutralContent: '#e2e8f0',
  darkSuccess: '#2fae7e',
  darkSuccessContent: '#04140d',
  darkWarning: '#f59e0b',
  darkWarningContent: '#1a1205',
  darkError: '#f0533f',
  darkErrorContent: '#1a0603',
  darkInfo: '#4f9bff',
  darkInfoContent: '#031020',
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

  if (name === 'fontDisplay' || name === 'fontBody') {
    if (typeof value !== 'string' || value.trim().length === 0)
      return `${name} must be a non-empty font stack.`
    return null
  }

  if (typeof value !== 'string' || !HEX_RE.test(value))
    return `${name} must be a hex color (e.g. #146356).`
  if (
    name === 'primary' ||
    name === 'primaryDark' ||
    name === 'primaryLight' ||
    name === 'primaryContent' ||
    name === 'darkPrimary'
  ) {
    const { h, s } = hexToHsl(value)
    if (s > 80)
      return `${name} is too saturated (${s}% > 80% max). Pick a more muted tone — lower the saturation in the color picker.`
    if (
      (name === 'primary' || name === 'primaryDark' || name === 'primaryLight' || name === 'darkPrimary') &&
      h >= 270 &&
      h <= 290
    )
      return `${name} sits in the AI-purple band (hue ${h}°). Brand accents must stay outside 270°–290° — shift the hue toward green/teal.`
  }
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
