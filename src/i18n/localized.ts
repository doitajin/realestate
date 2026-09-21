import type { AppLocale } from './routing'

type LocalizedPrimitive = string | number | null | undefined
export type LocalizedValue =
  | LocalizedPrimitive
  | { [K in AppLocale]?: LocalizedPrimitive }
  | Record<string, LocalizedPrimitive>

/** A key we are willing to read as a locale code inside a stringified object. */
const LOCALE_KEY = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/

/**
 * Unwrap a **stringified** localized object.
 *
 * Payload's local API coerces an *object* handed to a `localized` field into a
 * JSON string, and that string lands verbatim in whichever locale row was
 * written (the default one when no `locale` was passed):
 *
 * ```ts
 * await payload.create({ collection: 'locations', data: { name: { en: 'Al Mouj' } } })
 * // locations_locales.name === '{"en":"Al Mouj"}'   ← one row, not a locale split
 * ```
 *
 * Every reader therefore receives a plain *string*, not `{ en, ar }`, so a
 * resolver that only special-cases objects hands raw JSON to the UI. Unwrapping
 * here lets a corrupted row degrade to its readable text.
 *
 * Deliberately narrow: the string must be a JSON object whose keys all look like
 * locale codes and whose values are all strings. Ordinary prose that happens to
 * begin with `{` is returned untouched.
 */
export function parseLocalizedJson(value: string): Record<string, string> | undefined {
  const s = value.trim()
  if (s.length < 8 || s.charCodeAt(0) !== 123 /* { */ || s.charCodeAt(s.length - 1) !== 125 /* } */) {
    return undefined
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(s)
  } catch {
    return undefined
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return undefined

  const rec = parsed as Record<string, unknown>
  const keys = Object.keys(rec)
  if (keys.length === 0 || !keys.every((k) => LOCALE_KEY.test(k))) return undefined

  const out: Record<string, string> = {}
  for (const key of keys) {
    const hit = rec[key]
    if (typeof hit !== 'string') return undefined
    out[key] = hit
  }
  return out
}

export function pickLocalized<T extends LocalizedValue>(
  value: T,
  locale: string,
  fallback: AppLocale = 'en',
): string {
  if (value === null || value === undefined) return ''
  if (typeof value === 'string') {
    // A stringified `{ en, ar }` reaches us as text; resolve it as the object it
    // was meant to be rather than printing the JSON.
    const unwrapped = parseLocalizedJson(value)
    return unwrapped ? pickLocalized(unwrapped, locale, fallback) : value
  }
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

/**
 * Collapse a possibly-localized value to a single string, preferring `en`.
 *
 * For call sites that just want *some* text (AI prompts, search payloads, log
 * lines) rather than a specific locale — use `pickLocalized` whenever the
 * rendered locale matters. Unwraps a stringified `{ en, ar }` too, so the
 * `typeof x === 'string' ? x : x?.en` idiom can't leak raw JSON.
 */
export function localizedText(value: unknown): string {
  const resolved = typeof value === 'string' ? (parseLocalizedJson(value) ?? value) : value
  if (typeof resolved === 'string') return resolved
  if (typeof resolved === 'number') return String(resolved)
  if (resolved && typeof resolved === 'object') {
    const rec = resolved as Record<string, unknown>
    const hit = rec.en ?? rec.ar ?? Object.values(rec)[0]
    if (typeof hit === 'string') return hit
    if (typeof hit === 'number') return String(hit)
  }
  return ''
}