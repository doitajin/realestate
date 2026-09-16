import type { Payload } from 'payload'
import { dispatchChannels, isSmsConfigured, isWhatsAppConfigured, type Channel, type OutboundMessage } from '@/lib/channels'
import { resolveTemplate, type TemplateResolution } from '@/lib/notificationTemplates'

export type NotificationType = 'system' | 'lead' | 'viewing' | 'property' | 'enquiry'

export type NotifyInput = {
  payload: Payload
  userId: number
  title: string
  /** Plain-text message. Pass a localized object to support bilingual in-app notes. */
  message: string | { en: string; ar: string }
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

/** A Payload localized field may arrive as a string or `{ en, ar }`. Normalize to a single string. */
function asString(v: unknown): string | undefined {
  if (v == null) return undefined
  if (typeof v === 'string') return v.trim() || undefined
  if (typeof v === 'object') {
    const o = v as Record<string, unknown>
    const hit = o.en ?? o.ar ?? Object.values(o)[0]
    return typeof hit === 'string' ? hit.trim() || undefined : undefined
  }
  return undefined
}

/**
 * Create the in-app notification (primary channel) and fan out to external
 * channels (email / whatsapp / sms) through `lib/channels`.
 *
 * Safety contract:
 *  - In-app creation is best-effort; a failure is swallowed so the trigger
 *    record (enquiry / viewing request) is never rolled back.
 *  - Every external channel is env-gated inside `lib/channels` and the whole
 *    dispatch is wrapped, so a missing provider or a delivery error can never
 *    break the primary business flow.
 *
 * Email actually sends only when SMTP_* is configured. WhatsApp/SMS are no-ops
 * until their provider env vars exist. This lets the full alert path run
 * end-to-end in dev/CI/test without external accounts.
 *
 * Template contract (see lib/notificationTemplates.ts):
 *  - `templateKey` resolves a `notification-templates` row; if one exists and is
 *    enabled its rendered body replaces `message` and its rendered subject
 *    replaces the email subject.
 *  - Templates are single-language, so a resolved body is delivered to every
 *    locale (what an editor previews is what gets sent).
 *  - `channel` gates delivery: `in_app` skips external channels, `email` skips
 *    the in-app row, `both` (the default when no template matches) sends both.
 *  - An existing but disabled template suppresses the notification entirely.
 */
export async function notifyUser(input: NotifyInput): Promise<void> {
  const { payload, userId, title, message, type, link } = input
  const email = asString(input.email)
  const phone = asString(input.phone)

  const resolution: TemplateResolution = input.templateKey
    ? await resolveTemplate(payload, input.templateKey, input.templateData ?? {})
    : { status: 'none' }

  // A template row exists but `enabled` is false — the editor turned this
  // notification off. Do not fall back to the hardcoded copy.
  if (resolution.status === 'disabled') return

  const rendered = resolution.status === 'ok' ? resolution : null
  const channel = rendered?.channel ?? 'both'
  const sendInApp = channel !== 'email'
  const sendExternal = channel !== 'in_app'

  const fallback = typeof message === 'string' ? { en: message, ar: message } : message
  // Guard against an empty rendered body so a half-saved template can never
  // deliver a blank notification.
  const messageObj = rendered?.body ? { en: rendered.body, ar: rendered.body } : fallback

  // 1) In-app notification — primary, always attempted (unless the template is
  // marked email-only).
  // The generated Payload types type `message` as `string | null`, but the
  // collection field is `localized: true` so Payload accepts `{ en, ar }` at
  // runtime. We cast to satisfy the typechecker while preserving runtime safety.
  if (sendInApp) {
    try {
      await payload.create({
        collection: 'notifications',
        data: {
          user: userId,
          title,
          message: messageObj as unknown as string,
          type,
          link: link ?? '/dashboard',
        },
        overrideAccess: true,
      })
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
    const outbound: OutboundMessage = {
      to: { email, phone, userId },
      subject: (rendered && rendered.subject) || input.subject || title,
      body: messageObj.en,
    }
    try {
      await dispatchChannels(channels, outbound)
    } catch {
      // External delivery must never break the primary flow.
    }
  }
}
