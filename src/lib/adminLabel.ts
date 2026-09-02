/**
 * Payload passes field/group labels to custom admin components as a
 * `StaticLabel`, which is EITHER a plain string OR a localized object
 * (`{ en: '…', ar: '…' }`). Rendering that object directly in JSX throws:
 *
 *   "Objects are not valid as a React child (found: object with keys {en, ar})"
 *
 * Custom Field components (ColorPicker, IconPicker, …) receive the raw label,
 * so they must normalize it before rendering.
 *
 * Resolution order: current admin locale → 'en' → 'ar' → first non-empty value.
 */
export function toLabelString(label: unknown, localeCode?: string): string {
  if (label === null || label === undefined) return ''
  if (typeof label === 'string') return label
  if (typeof label === 'number') return String(label)
  if (typeof label !== 'object') return ''

  const rec = label as Record<string, unknown>
  const candidates = [localeCode, 'en', 'ar'].filter((c): c is string => typeof c === 'string')

  for (const code of candidates) {
    const v = rec[code]
    if (typeof v === 'string' && v.length > 0) return v
    if (typeof v === 'number') return String(v)
  }

  for (const v of Object.values(rec)) {
    if (typeof v === 'string' && v.length > 0) return v
    if (typeof v === 'number') return String(v)
  }

  return ''
}
