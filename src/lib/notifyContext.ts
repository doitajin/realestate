import type { Payload } from 'payload'
import { localizedValue } from '@/lib/savedSearch'

/**
 * Small helpers that turn a relationship reference (either an id or an already
 * populated object) into a plain string suitable for `{{token}}` substitution.
 *
 * All lookups are best-effort: a failure yields an empty string so a notification
 * is never blocked by an optional piece of context.
 */

function refId(ref: unknown): number | null {
  if (ref == null) return null
  const id = typeof ref === 'object' ? (ref as { id?: unknown }).id : ref
  const num = Number(id)
  return Number.isFinite(num) && num > 0 ? num : null
}

/** Resolve a `users` relationship to a display name. */
export async function resolveUserName(payload: Payload, ref: unknown): Promise<string> {
  const id = refId(ref)
  if (!id) return ''
  const doc = await payload
    .findByID({ collection: 'users', id, depth: 0, overrideAccess: true })
    .catch(() => null)
  const name = (doc as { name?: unknown } | null)?.name
  return typeof name === 'string' ? name : ''
}

/** Resolve a `properties` relationship to its (possibly localized) title. */
export async function resolvePropertyTitle(payload: Payload, ref: unknown): Promise<string> {
  // Handle case where ref is a localized object { en: '...', ar: '...' }
  if (ref && typeof ref === 'object' && 'en' in ref) {
    return String(ref.en) || ''
  }
  const id = refId(ref)
  if (!id) return ''
  const doc = await payload
    .findByID({ collection: 'properties', id, depth: 0, overrideAccess: true })
    .catch(() => null)
  return localizedValue((doc as { title?: unknown } | null)?.title) ?? ''
}

/** Format a date for a notification body. Returns '' when the input is not a date. */
export function formatNotificationDate(value: unknown): string {
  if (value == null || value === '') return ''
  const date = value instanceof Date ? value : new Date(String(value))
  if (Number.isNaN(date.getTime())) return ''
  return `${date.toISOString().slice(0, 10)} ${date.toISOString().slice(11, 16)}`
}
