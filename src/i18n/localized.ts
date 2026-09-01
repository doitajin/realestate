import type { AppLocale } from './routing'

type LocalizedPrimitive = string | number | null | undefined
export type LocalizedValue =
  | LocalizedPrimitive
  | { [K in AppLocale]?: LocalizedPrimitive }
  | Record<string, LocalizedPrimitive>

export function pickLocalized<T extends LocalizedValue>(
  value: T,
  locale: string,
  fallback: AppLocale = 'en',
): string {
  if (value === null || value === undefined) return ''
  if (typeof value === 'string') return value
  if (typeof value === 'number') return String(value)

  const rec = value as Record<string, LocalizedPrimitive>
  const candidates = [locale, fallback, 'en']
  for (const code of candidates) {
    const v = rec[code]
    if (typeof v === 'string' && v.length > 0) return v
    if (typeof v === 'number') return String(v)
  }

  for (const key of Object.keys(rec)) {
    const v = rec[key]
    if (typeof v === 'string' && v.length > 0) return v
    if (typeof v === 'number') return String(v)
  }
  return ''
}