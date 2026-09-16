import { sendEmail } from '@/lib/email'

/**
 * Pluggable customer notification channels (spec §11, §19).
 *
 * Design: every channel is env-gated. When its provider env vars are absent
 * the channel logs the intended message (dev/test safe) instead of throwing,
 * so the alerts engine can run end-to-end without external accounts.
 *
 * - Email: real via nodemailer when SMTP_* is configured (see lib/email.ts).
 * - WhatsApp: Meta WhatsApp Cloud API (default) or Twilio, chosen by
 *   WHATSAPP_PROVIDER. No-op with a logged reason when unconfigured.
 * - SMS: Twilio (TWILIO_SMS_FROM). No-op when unconfigured.
 * - In-App: written to the `notifications` collection by the caller.
 */

export type Channel = 'email' | 'whatsapp' | 'sms' | 'in_app'
export type DispatchResult = { channel: Channel; sent: boolean; reason?: string }

export type OutboundMessage = {
  to: { email?: string; phone?: string; userId?: string | number }
  subject: string
  body: string
  // In-app only
  inApp?: { title: string; link?: string; type?: string }
}

/** WhatsApp/SMS are plain-text channels: strip tags and collapse whitespace. */
function toPlainText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** E.164-friendly: keep an optional leading +, drop every other separator. */
function normalizePhone(phone: string): string {
  const trimmed = phone.trim()
  const plus = trimmed.startsWith('+') || trimmed.startsWith('00')
  const digits = trimmed.replace(/[^\d]/g, '')
  return `${plus ? '+' : ''}${digits}`
}

async function postJson(
  url: string,
  body: unknown,
  headers: Record<string, string>,
): Promise<{ ok: boolean; status: number; error?: string }> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  })
  if (res.ok) return { ok: true, status: res.status }
  let error = `HTTP ${res.status}`
  try {
    const data = (await res.json()) as { error?: { message?: string }; message?: string }
    error = data?.error?.message || data?.message || error
  } catch {
    // keep the HTTP status as the reason
  }
  return { ok: false, status: res.status, error }
}

async function postForm(
  url: string,
  body: Record<string, string>,
  headers: Record<string, string>,
): Promise<{ ok: boolean; status: number; error?: string }> {
  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: new URLSearchParams(body).toString(),
    signal: AbortSignal.timeout(10_000),
  })
  if (res.ok) return { ok: true, status: res.status }
  let error = `HTTP ${res.status}`
  try {
    const data = (await res.json()) as { message?: string }
    error = data?.message || error
  } catch {
    // keep the HTTP status as the reason
  }
  return { ok: false, status: res.status, error }
}

/* ---------------- WhatsApp ---------------- */

type WhatsAppProvider = 'meta' | 'twilio'

function whatsappProvider(): WhatsAppProvider {
  const p = (process.env.WHATSAPP_PROVIDER || 'meta').toLowerCase()
  return p === 'twilio' ? 'twilio' : 'meta'
}

/** True when enough env exists to attempt a WhatsApp send. */
export function isWhatsAppConfigured(): boolean {
  if (whatsappProvider() === 'twilio') {
    return Boolean(
      process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_WHATSAPP_FROM,
    )
  }
  return Boolean(process.env.WHATSAPP_API_KEY && process.env.WHATSAPP_PHONE_NUMBER_ID)
}

async function sendMetaWhatsApp(to: string, body: string): Promise<{ ok: boolean; error?: string }> {
  const token = process.env.WHATSAPP_API_KEY as string
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID as string
  const version = process.env.WHATSAPP_GRAPH_VERSION || 'v21.0'
  const res = await postJson(
    `https://graph.facebook.com/${version}/${phoneId}/messages`,
    {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to,
      type: 'text',
      text: { preview_url: false, body },
    },
    { authorization: `Bearer ${token}` },
  )
  return { ok: res.ok, error: res.error }
}

async function sendTwilioWhatsApp(to: string, body: string): Promise<{ ok: boolean; error?: string }> {
  const sid = process.env.TWILIO_ACCOUNT_SID as string
  const authToken = process.env.TWILIO_AUTH_TOKEN as string
  const from = process.env.TWILIO_WHATSAPP_FROM as string
  const basic = Buffer.from(`${sid}:${authToken}`).toString('base64')
  const res = await postForm(
    `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
    { From: from.startsWith('whatsapp:') ? from : `whatsapp:${from}`, To: `whatsapp:${to}`, Body: body },
    { authorization: `Basic ${basic}`, 'content-type': 'application/x-www-form-urlencoded' },
  )
  return { ok: res.ok, error: res.error }
}

export async function sendEmailChannel(msg: OutboundMessage): Promise<DispatchResult> {
  if (!msg.to.email) return { channel: 'email', sent: false, reason: 'no email address' }
  const res = await sendEmail({
    to: msg.to.email,
    subject: msg.subject,
    html: msg.body,
    text: msg.body.replace(/<[^>]+>/g, ''),
  })
  return { channel: 'email', sent: res.sent, reason: res.reason }
}

export async function sendWhatsAppChannel(msg: OutboundMessage): Promise<DispatchResult> {
  if (!msg.to.phone) return { channel: 'whatsapp', sent: false, reason: 'no phone number' }
  if (!isWhatsAppConfigured()) {
    return { channel: 'whatsapp', sent: false, reason: 'WhatsApp provider not configured' }
  }
  const to = normalizePhone(msg.to.phone)
  const body = toPlainText(msg.body)
  try {
    const result =
      whatsappProvider() === 'twilio'
        ? await sendTwilioWhatsApp(to, body)
        : await sendMetaWhatsApp(to, body)
    if (result.ok) return { channel: 'whatsapp', sent: true }
    console.error(`[channels] WhatsApp send failed: ${result.error}`)
    return { channel: 'whatsapp', sent: false, reason: result.error }
  } catch (err) {
    console.error('[channels] WhatsApp send error:', (err as Error).message)
    return { channel: 'whatsapp', sent: false, reason: (err as Error).message }
  }
}

/* ---------------- SMS (Twilio) ---------------- */

/** True when enough env exists to attempt an SMS send. */
export function isSmsConfigured(): boolean {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_SMS_FROM,
  )
}

export async function sendSmsChannel(msg: OutboundMessage): Promise<DispatchResult> {
  if (!msg.to.phone) return { channel: 'sms', sent: false, reason: 'no phone number' }
  if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN || !process.env.TWILIO_SMS_FROM) {
    return { channel: 'sms', sent: false, reason: 'SMS provider not configured' }
  }
  const to = normalizePhone(msg.to.phone)
  const body = toPlainText(msg.body).slice(0, 1600)
  try {
    const sid = process.env.TWILIO_ACCOUNT_SID as string
    const basic = Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString('base64')
    const res = await postForm(
      `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
      { From: process.env.TWILIO_SMS_FROM as string, To: to, Body: body },
      { authorization: `Basic ${basic}`, 'content-type': 'application/x-www-form-urlencoded' },
    )
    if (res.ok) return { channel: 'sms', sent: true }
    console.error(`[channels] SMS send failed: ${res.error}`)
    return { channel: 'sms', sent: false, reason: res.error }
  } catch (err) {
    console.error('[channels] SMS send error:', (err as Error).message)
    return { channel: 'sms', sent: false, reason: (err as Error).message }
  }
}

export async function sendInAppChannel(msg: OutboundMessage): Promise<DispatchResult> {
  if (!msg.to.userId) return { channel: 'in_app', sent: false, reason: 'no userId' }
  // Caller (alerts engine) writes the notification; this is a pass-through marker.
  return { channel: 'in_app', sent: true }
}

export async function dispatchChannels(
  channels: Channel[],
  msg: OutboundMessage,
): Promise<DispatchResult[]> {
  const tasks = channels.map((c) => {
    switch (c) {
      case 'email':
        return sendEmailChannel(msg)
      case 'whatsapp':
        return sendWhatsAppChannel(msg)
      case 'sms':
        return sendSmsChannel(msg)
      case 'in_app':
        return sendInAppChannel(msg)
      default:
        return Promise.resolve({ channel: c, sent: false, reason: 'unknown channel' })
    }
  })
  return Promise.all(tasks)
}
