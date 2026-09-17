import type { Payload } from 'payload'

/**
 * Runtime resolver for the `notification-templates` collection.
 *
 * Historically the collection was authoring-only: templates could be created and
 * previewed in the dashboard, but `notifyUser()` always sent the hardcoded i18n
 * strings passed by the caller, so editing a template changed nothing.
 *
 * This module closes that gap. Callers pass a stable `templateKey` (plus a bag of
 * `templateData`), and `resolveTemplate()` returns the rendered subject/body that
 * should actually be delivered.
 *
 * Resolution contract:
 *  - `none`      — no template row for this key (or the lookup failed). Caller
 *                  keeps using its hardcoded i18n strings. Safe default.
 *  - `disabled`  — a row exists but `enabled` is false, i.e. "do not send this
 *                  notification at all". The caller must suppress delivery.
 *  - `ok`        — rendered `{ subject, body, channel }`, ready to send.
 *
 * Lookups are cached briefly (60s) because some triggers fan out to many
 * recipients (saved-search alerts can notify hundreds of customers) and every
 * recipient previously meant another query.
 */

export type TemplateChannel = 'in_app' | 'email' | 'both'

export type TemplateResolution =
  | { status: 'none' }
  | { status: 'disabled'; channel: TemplateChannel }
  | { status: 'ok'; channel: TemplateChannel; subject: string; body: string }

export type TemplateCategory =
  | 'enquiry'
  | 'viewing'
  | 'property'
  | 'lead'
  | 'account'
  | 'system'

export type NotificationTemplateSeed = {
  key: string
  name: string
  category: TemplateCategory
  channel: TemplateChannel
  subject: string
  body: string
  variables: { token: string; description: string }[]
  sampleData: Record<string, string>
}

/**
 * Canonical keys the application resolves at send time. This array is the single
 * source of truth: `scripts/seed.ts` uses it to create the rows, and the admin
 * description on the collection points editors at it.
 *
 * Every token used below must be supplied by the corresponding `notifyUser()`
 * call site — see `templateData` in `src/collections/*.ts`.
 */
export const DEFAULT_NOTIFICATION_TEMPLATES: NotificationTemplateSeed[] = [
  {
    key: 'enquiry_received',
    name: 'Enquiry received (agent)',
    category: 'enquiry',
    channel: 'both',
    subject: 'New enquiry from {{customerName}}',
    body: '{{customerName}} submitted a new {{enquiryType}} enquiry about {{propertyTitle}}.',
    variables: [
      { token: 'customerName', description: 'Name captured on the enquiry form' },
      { token: 'propertyTitle', description: 'Title of the property enquired about' },
      { token: 'enquiryType', description: 'Enquiry type, e.g. general / site_visit' },
    ],
    sampleData: { customerName: 'Aisha', propertyTitle: 'Marina Heights', enquiryType: 'general' },
  },
  {
    key: 'viewing_request_received',
    name: 'Viewing requested (agent)',
    category: 'viewing',
    channel: 'both',
    subject: 'New viewing request — {{propertyTitle}}',
    body: '{{customerName}} requested a viewing of {{propertyTitle}} on {{requestedDate}}.',
    variables: [
      { token: 'customerName', description: 'Customer requesting the viewing' },
      { token: 'propertyTitle', description: 'Property to be viewed' },
      { token: 'requestedDate', description: 'Requested date (YYYY-MM-DD HH:mm, UTC)' },
    ],
    sampleData: {
      customerName: 'Aisha',
      propertyTitle: 'Marina Heights',
      requestedDate: '2026-09-12 10:00',
    },
  },
  {
    key: 'viewing_status_updated',
    name: 'Viewing status changed (customer)',
    category: 'viewing',
    channel: 'both',
    subject: 'Viewing update — {{propertyTitle}}',
    body: 'Your viewing of {{propertyTitle}} has been {{status}}.',
    variables: [
      { token: 'propertyTitle', description: 'Property the viewing is for' },
      { token: 'status', description: 'New status, e.g. confirmed / cancelled / rescheduled' },
    ],
    sampleData: { propertyTitle: 'Marina Heights', status: 'confirmed' },
  },
  {
    key: 'viewing_agent_cancelled',
    name: 'Viewing cancelled by customer (agent)',
    category: 'viewing',
    channel: 'both',
    subject: 'Viewing cancelled — {{propertyTitle}}',
    body: '{{customerName}} cancelled their viewing of {{propertyTitle}}.',
    variables: [
      { token: 'customerName', description: 'Customer who cancelled' },
      { token: 'propertyTitle', description: 'Property the viewing was for' },
    ],
    sampleData: { customerName: 'Aisha', propertyTitle: 'Marina Heights' },
  },
  {
    key: 'viewing_agent_rescheduled',
    name: 'Viewing reschedule requested (agent)',
    category: 'viewing',
    channel: 'both',
    subject: 'Reschedule requested — {{propertyTitle}}',
    body: '{{customerName}} asked to reschedule their viewing of {{propertyTitle}}.',
    variables: [
      { token: 'customerName', description: 'Customer requesting the reschedule' },
      { token: 'propertyTitle', description: 'Property the viewing is for' },
    ],
    sampleData: { customerName: 'Aisha', propertyTitle: 'Marina Heights' },
  },
  {
    key: 'viewing_completed',
    name: 'Rate your experience (customer)',
    category: 'viewing',
    channel: 'both',
    subject: 'How was your viewing?',
    body: 'Your viewing of {{propertyTitle}} is complete. Share your experience with others.',
    variables: [{ token: 'propertyTitle', description: 'Property that was viewed' }],
    sampleData: { propertyTitle: 'Marina Heights' },
  },
  {
    key: 'saved_search_match',
    name: 'Saved search match (customer)',
    category: 'property',
    channel: 'both',
    subject: 'New match for {{searchName}}',
    body: 'A new {{purpose}} property matching {{searchName}} is now available.',
    variables: [
      { token: 'searchName', description: 'Name the customer gave the saved search' },
      { token: 'purpose', description: 'Sale or rent' },
    ],
    sampleData: { searchName: '2BR in Muscat', purpose: 'sale' },
  },
]

const TOKEN_PATTERN = /\{\{\s*([\w.]+)\s*\}\}/g
const CACHE_TTL_MS = 60_000

const NONE: TemplateResolution = { status: 'none' }

type CachedTemplate = {
  enabled: boolean
  channel: TemplateChannel
  subject: string
  body: string
}

type CacheEntry = { expiresAt: number; value: CachedTemplate | null }

const cache = new Map<string, CacheEntry>()

/** Drop cached templates — used after an editor saves a template so changes apply immediately. */
export function clearNotificationTemplateCache(key?: string): void {
  if (key) cache.delete(key)
  else cache.clear()
}

function lookupValue(data: Record<string, unknown>, path: string): unknown {
  if (Object.prototype.hasOwnProperty.call(data, path)) return data[path]
  return path.split('.').reduce<unknown>((acc, part) => {
    if (acc == null || typeof acc !== 'object') return undefined
    return (acc as Record<string, unknown>)[part]
  }, data)
}

/**
 * Replace `{{token}}` placeholders. Unresolved tokens are left verbatim so an
 * editor sees the same text in a delivered message as in the dashboard preview.
 */
export function substituteTokens(input: string, data: Record<string, unknown>): string {
  if (!input) return ''
  return input.replace(TOKEN_PATTERN, (_match, token: string) => {
    const value = lookupValue(data, token)
    if (value === undefined || value === null || value === '') return `{{${token}}}`
    return String(value)
  })
}

async function loadTemplate(
  payload: Payload,
  key: string,
  locale: 'en' | 'ar',
): Promise<CachedTemplate | null> {
  const now = Date.now()
  const cacheKey = `${locale}:${key}`
  const hit = cache.get(cacheKey)
  if (hit && hit.expiresAt > now) return hit.value

  const res = await payload.find({
    collection: 'notification-templates',
    where: { key: { equals: key } },
    limit: 1,
    depth: 0,
    // Templates are localized, so the row read here decides which language the
    // delivered body is in. Omitting `locale` reads the default ('en') and every
    // recipient then gets English — which is what an Arabic reader used to see
    // even though the template had an Arabic body all along.
    locale,
    overrideAccess: true,
  })

  const doc = res?.docs?.[0] ?? null
  const value: CachedTemplate | null = doc
    ? {
        enabled: doc.enabled !== false,
        channel: (doc.channel ?? 'both') as TemplateChannel,
        subject: doc.subject ?? '',
        body: doc.body ?? '',
      }
    : null

  cache.set(cacheKey, { expiresAt: now + CACHE_TTL_MS, value })
  return value
}

/**
 * Look up `key` and render it with `data`, for one locale.
 *
 * `locale` selects which localized `subject`/`body` is read — call once per locale
 * you intend to deliver, since a template row is not a translation table. Payload's
 * `fallbackLocale: 'en'` still applies, so a template with no Arabic body serves
 * the English one rather than nothing.
 *
 * Never throws — a failure degrades to `none` so the caller's built-in copy is used.
 */
export async function resolveTemplate(
  payload: Payload,
  key: string,
  data: Record<string, unknown> = {},
  locale: 'en' | 'ar' = 'en',
): Promise<TemplateResolution> {
  if (!key) return NONE

  let doc: CachedTemplate | null
  try {
    doc = await loadTemplate(payload, key, locale)
  } catch {
    // Collection missing / DB unavailable: fall back to hardcoded strings.
    return NONE
  }

  if (!doc) return NONE
  if (!doc.enabled) return { status: 'disabled', channel: doc.channel }

  return {
    status: 'ok',
    channel: doc.channel,
    subject: substituteTokens(doc.subject, data),
    body: substituteTokens(doc.body, data),
  }
}
