import type { Payload, PayloadRequest } from 'payload'
import { dispatchChannels, isSmsConfigured, isWhatsAppConfigured, type Channel, type OutboundMessage } from '@/lib/channels'
import { resolveTemplate, type TemplateResolution } from '@/lib/notificationTemplates'
import { getLocalizedPath } from '@/i18n/path'
import { parseLocalizedJson } from '@/i18n/localized'

/** Locales a notification is written for — mirrors `localization.locales` in `payload.config.ts`. */
const NOTIFICATION_LOCALES = ['en', 'ar'] as const
type NotificationLocale = (typeof NOTIFICATION_LOCALES)[number]

/** A link that already carries a locale segment, so it must not be prefixed twice. */
const LOCALE_PREFIX = /^\/(?:en|ar)(?:\/|$)/

/**
 * The locale this recipient reads the site in.
 *
 * `notifications.link` is a single non-localized field, so it can only point at
 * one language. Every route lives under `/[locale]/…`, and a bare `/dashboard/agent`
 * is redirected to the *default* locale — which silently sends Arabic readers to
 * the English dashboard. The recipient's own preference is the only honest input.
 *
 * Takes the whole `req` when there is one so the read joins the caller's
 * transaction instead of opening a second connection.
 */
async function recipientLocaleOf(
  payload: Payload,
  userId: number,
  req?: PayloadRequest,
): Promise<NotificationLocale> {
  const user = await payload
    .findByID({ collection: 'users', id: userId, depth: 0, overrideAccess: true, req })
    .catch(() => null)
  return (user as { preferredLanguage?: string } | null)?.preferredLanguage === 'ar' ? 'ar' : 'en'
}

/** Prefix a locale-less path with the reader's locale; leave an already-prefixed one alone. */
function localizedLink(locale: NotificationLocale, link: string): string {
  return LOCALE_PREFIX.test(link) ? link : getLocalizedPath(locale, link)
}

export type NotificationType = 'system' | 'lead' | 'viewing' | 'property' | 'enquiry'

/**
 * Copy that may be supplied in every site locale.
 *
 * A plain `string` is treated as `en`-only: we never invent an Arabic row for
 * copy the caller did not translate, so the fallback locale keeps serving it.
 */
export type LocalizedText = string | { en?: string; ar?: string }

export type NotifyInput = {
  payload: Payload
  /**
   * The request that triggered this notification, when there is one.
   *
   * **Always pass it from inside a hook.** Nested writes then join the caller's
   * transaction. Omit it and they open a *second* transaction instead, which
   * deadlocks against the first as soon as the caller has already locked a row
   * that the notification's foreign key needs: an agent-application approval
   * updates the `users` row, and the follow-up `insert into notifications` (FK
   * on `users.id`) then waits on that lock forever. Observed as a hang with
   * `pg_stat_activity` showing one `idle in transaction` and one `Lock /
   * transactionid` waiter.
   */
  req?: PayloadRequest
  userId: number
  /**
   * In-app headline. Prefer `{ en, ar }` so each reader gets their own locale —
   * `notifications.title` is `localized + required`, so every locale row this
   * helper writes needs a value (see `toLocaleMap`).
   */
  title: LocalizedText
  /** Plain-text message. Pass a localized object to support bilingual in-app notes. */
  message: LocalizedText
  type: NotificationType
  link?: string
  /** Optional contact for external channels. Localized fields are normalized automatically. */
  email?: string | Record<string, string> | null
  phone?: string | Record<string, string> | null
  subject?: string
  /**
   * Machine key of a `notification-templates` row to render for this send.
   * When omitted (or when no row exists) the hardcoded `title`/`message` are used.
   */
  templateKey?: string
  /** Values for `{{token}}` placeholders in the resolved template. */
  templateData?: Record<string, unknown>
}

/**
 * A Payload localized field may arrive as a string or `{ en, ar }`. Normalize to
 * a single string. A string that is really a stringified `{ en, ar }` — what the
 * local API stores when an object is written to a `localized` field — is
 * unwrapped too, so it cannot reach a template token as raw JSON.
 */
function asString(v: unknown): string | undefined {
  const value = typeof v === 'string' ? (parseLocalizedJson(v) ?? v) : v
  if (value == null) return undefined
  if (typeof value === 'string') return value.trim() || undefined
  if (typeof value === 'object') {
    const o = value as Record<string, unknown>
    const hit = o.en ?? o.ar ?? Object.values(o)[0]
    return typeof hit === 'string' ? hit.trim() || undefined : undefined
  }
  return undefined
}

/**
 * Normalize `LocalizedText` into a per-locale map, dropping empty entries.
 *
 * A plain string yields `{ en }` only — see the `LocalizedText` note.
 */
function toLocaleMap(value: LocalizedText): Partial<Record<NotificationLocale, string>> {
  if (typeof value === 'string') {
    return value.trim() ? { en: value } : {}
  }
  const out: Partial<Record<NotificationLocale, string>> = {}
  for (const locale of NOTIFICATION_LOCALES) {
    const candidate = value[locale]
    if (typeof candidate === 'string' && candidate.trim()) out[locale] = candidate
  }
  return out
}

/**
 * Create the in-app notification (primary channel) and fan out to external
 * channels (email / whatsapp / sms) through `lib/channels`.
 *
 * Safety contract:
 *  - Every external channel is env-gated inside `lib/channels` and the whole
 *    dispatch is wrapped, so a missing provider or a delivery error can never
 *    break the primary business flow.
 *  - In-app creation is wrapped too, but be precise about what that buys you:
 *    when `req` is threaded the write shares the caller's transaction, so a
 *    failure aborts that transaction as well — the catch only isolates callers
 *    that run outside one (a route handler, a script). A silent catch is not a
 *    licence to ignore a broken write: check the rows, not the absence of a log.
 *
 * Email actually sends only when SMTP_* is configured. WhatsApp/SMS are no-ops
 * until their provider env vars exist. This lets the full alert path run
 * end-to-end in dev/CI/test without external accounts.
 *
 * Template contract (see lib/notificationTemplates.ts):
 *  - `templateKey` resolves a `notification-templates` row; if one exists and is
 *    enabled its rendered body replaces `message` and its rendered subject
 *    replaces the email subject.
 *  - Templates are localized, so the row is resolved **once per locale** and each
 *    locale gets its own body. A locale the template has no copy for falls back
 *    to the English render, mirroring Payload's `fallbackLocale`.
 *  - `channel` gates delivery: `in_app` skips external channels, `email` skips
 *    the in-app row, `both` (the default when no template matches) sends both.
 *  - An existing but disabled template suppresses the notification entirely.
 *
 * Locale contract:
 *  - `title` / `message` accept `{ en, ar }` and each locale is written to its
 *    own `notifications_locales` row, so a reader sees their own language.
 *  - A plain string is `en`-only; the `ar` row is left absent and Payload's
 *    fallback locale serves it.
 *  - `link` is a single non-localized field, so it is prefixed with the
 *    **recipient's** locale before it is stored. Pass a locale-less path
 *    (`/dashboard/agent`); an already-prefixed link is left untouched.
 *  - External channels are sent once, in the recipient's locale.
 */
function localizeTemplateData(
  data: Record<string, unknown>,
  locale: NotificationLocale,
): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [key, val] of Object.entries(data)) {
    if (val && typeof val === 'object' && !Array.isArray(val) && ('en' in val || 'ar' in val)) {
      const map = val as { en?: unknown; ar?: unknown }
      out[key] = map[locale] ?? map.en ?? map.ar ?? ''
    } else {
      out[key] = val
    }
  }
  return out
}

export async function notifyUser(input: NotifyInput): Promise<void> {
  const { payload, userId, title, message, type, link, req } = input
  const email = asString(input.email)
  const phone = asString(input.phone)

  // A template row is **not** a translation table: `subject` and `body` are
  // localized fields, so each locale has to be read on its own. Values in
  // `templateData` may carry `{ en, ar }` maps so enum labels and titles
  // render in the matching language rather than leaking English into Arabic.
  const rawTemplateData = input.templateData ?? {}
  const enResolution: TemplateResolution = input.templateKey
    ? await resolveTemplate(payload, input.templateKey, localizeTemplateData(rawTemplateData, 'en'), 'en')
    : { status: 'none' }

  // A template row exists but `enabled` is false — the editor turned this
  // notification off. Do not fall back to the hardcoded copy. `enabled` is not
  // localized, so the English read settles it for both locales.
  if (enResolution.status === 'disabled') return

  const renderedEn = enResolution.status === 'ok' ? enResolution : null
  const arResolution: TemplateResolution =
    renderedEn && input.templateKey
      ? await resolveTemplate(payload, input.templateKey, localizeTemplateData(rawTemplateData, 'ar'), 'ar')
      : { status: 'none' }
  const renderedAr = arResolution.status === 'ok' ? arResolution : null

  const channel = renderedEn?.channel ?? 'both'
  const sendInApp = channel !== 'email'
  const sendExternal = channel !== 'in_app'

  const recipientLocale = await recipientLocaleOf(payload, userId, req)

  // Guard against an empty rendered body so a half-saved template can never
  // deliver a blank notification. A template with no body in a given language
  // falls back to the English render, mirroring Payload's own `fallbackLocale`.
  const messageObj: LocalizedText = renderedEn?.body
    ? { en: renderedEn.body, ar: renderedAr?.body || renderedEn.body }
    : message

  // 1) In-app notification — primary, always attempted (unless the template is
  // marked email-only).
  //
  // Payload does NOT split a `{ en, ar }` object across locale rows: handed an
  // object for a localized field it JSON-stringifies it into the *default*
  // locale, and every other locale then reads that same JSON blob back. Each
  // locale is therefore written explicitly — `locale` on `create` for the
  // default, then one `update` per remaining locale. `title` is
  // `localized + required`, so each of those updates must resend it.
  if (sendInApp) {
    try {
      const titles = toLocaleMap(title)
      const bodies = toLocaleMap(messageObj)
      const primaryTitle = titles.en ?? titles.ar ?? ''
      const primaryBody = bodies.en ?? bodies.ar

      const created = await payload.create({
        collection: 'notifications',
        data: {
          user: userId,
          title: primaryTitle,
          message: primaryBody,
          type,
          link: localizedLink(recipientLocale, link ?? '/dashboard'),
        },
        overrideAccess: true,
        locale: 'en',
        req,
      })

      for (const locale of NOTIFICATION_LOCALES) {
        if (locale === 'en') continue
        const localeTitle = titles[locale]
        const localeBody = bodies[locale]
        // Nothing was translated for this locale — leave the row absent so the
        // fallback locale keeps serving it.
        if (!localeTitle && !localeBody) continue
        await payload.update({
          collection: 'notifications',
          id: created.id,
          data: {
            title: localeTitle ?? primaryTitle,
            message: localeBody ?? primaryBody,
          },
          overrideAccess: true,
          locale,
          req,
        })
      }
    } catch {
      // The core record (enquiry / viewing request) is already saved.
    }
  }

  // 2) External channels — env-gated, never throw.
  if (sendExternal) {
    const channels: Channel[] = ['email']
    if (phone) {
      // Prefer WhatsApp when a provider is configured; SMS is the fallback for
      // deployments without WhatsApp. Sending both would double-message.
      if (isWhatsAppConfigured()) channels.push('whatsapp')
      else if (isSmsConfigured()) channels.push('sms')
    }
    const subject =
      (recipientLocale === 'ar' ? renderedAr?.subject : renderedEn?.subject) ||
      renderedEn?.subject ||
      input.subject ||
      (typeof title === 'string' ? title : title[recipientLocale] ?? title.en ?? title.ar ?? '')
    const body =
      typeof messageObj === 'string'
        ? messageObj
        : messageObj[recipientLocale] ?? messageObj.en ?? messageObj.ar ?? ''
    const outbound: OutboundMessage = {
      to: { email, phone, userId },
      subject,
      body,
    }
    try {
      await dispatchChannels(channels, outbound)
    } catch {
      // External delivery must never break the primary flow.
    }
  }
}
