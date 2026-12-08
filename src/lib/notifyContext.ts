import type { Payload } from 'payload'
import { localizedValue, localizedValueFor } from '@/lib/savedSearch'

/**
 * Small helpers that turn a relationship reference (either an id or an already
 * populated object) into plain or localized `{ en, ar }` strings suitable for
 * `{{token}}` substitution.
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

/** Resolve a `properties` relationship to localized `{ en, ar }` titles. */
export async function resolvePropertyTitles(
  payload: Payload,
  ref: unknown,
): Promise<{ en: string; ar: string }> {
  if (ref && typeof ref === 'object' && ('en' in ref || 'ar' in ref)) {
    const en = localizedValueFor(ref, 'en') ?? ''
    const ar = localizedValueFor(ref, 'ar') ?? en
    return { en, ar }
  }
  const id = refId(ref)
  if (!id) return { en: '', ar: '' }
  const doc = await payload
    .findByID({ collection: 'properties', id, depth: 0, locale: 'all', overrideAccess: true })
    .catch(() => null)
  const rawTitle = (doc as { title?: unknown } | null)?.title
  const en = localizedValueFor(rawTitle, 'en') ?? localizedValue(rawTitle) ?? ''
  const ar = localizedValueFor(rawTitle, 'ar') ?? en
  return { en, ar }
}

/** Resolve a `properties` relationship to its default localized title. */
export async function resolvePropertyTitle(payload: Payload, ref: unknown): Promise<string> {
  const titles = await resolvePropertyTitles(payload, ref)
  return titles.en || titles.ar
}

const ENQUIRY_TYPE_LABELS: Record<string, { en: string; ar: string }> = {
  general: { en: 'general', ar: 'عام' },
  brochure_download: { en: 'brochure download', ar: 'تنزيل الكتيب' },
  site_visit: { en: 'site visit', ar: 'زيارة ميدانية' },
  investment_consultation: { en: 'investment consultation', ar: 'استشارة استثمارية' },
}

export function localizedEnquiryType(value: unknown): { en: string; ar: string } {
  const key = typeof value === 'string' ? value : ''
  return ENQUIRY_TYPE_LABELS[key] ?? { en: key, ar: key }
}

const VIEWING_STATUS_LABELS: Record<string, { en: string; ar: string }> = {
  confirm: { en: 'confirmed', ar: 'مؤكد' },
  confirmed: { en: 'confirmed', ar: 'مؤكد' },
  reschedule: { en: 'rescheduled', ar: 'أُعيدت جدولته' },
  rescheduled: { en: 'rescheduled', ar: 'أُعيدت جدولته' },
  cancel: { en: 'cancelled', ar: 'ملغى' },
  cancelled: { en: 'cancelled', ar: 'ملغى' },
  complete: { en: 'marked complete', ar: 'مكتمل' },
  completed: { en: 'marked complete', ar: 'مكتمل' },
  no_show: { en: 'marked no-show', ar: 'عدم حضور' },
}

export function localizedViewingStatus(value: unknown): { en: string; ar: string } {
  const key = typeof value === 'string' ? value : ''
  return VIEWING_STATUS_LABELS[key] ?? { en: key, ar: key }
}

/** Format a date for a notification body. Returns '' when the input is not a date. */
export function formatNotificationDate(value: unknown): string {
  if (value == null || value === '') return ''
  const date = value instanceof Date ? value : new Date(String(value))
  if (Number.isNaN(date.getTime())) return ''
  return `${date.toISOString().slice(0, 10)} ${date.toISOString().slice(11, 16)}`
}
