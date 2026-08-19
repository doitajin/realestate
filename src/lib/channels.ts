import { sendEmail } from '@/lib/email'

/**
 * Pluggable customer notification channels (spec §11, §19).
 *
 * Design: every channel is env-gated. When its provider env vars are absent
 * the channel logs the intended message (dev/test safe) instead of throwing,
 * so the alerts engine can run end-to-end without external accounts.
 *
 * - Email: real via nodemailer when SMTP_* is configured (see lib/email.ts).
 * - WhatsApp: stubbed — drop in a Twilio / Meta provider behind WHATSAPP_API_KEY.
 * - SMS: stubbed — drop in a Twilio / MessageBird provider behind SMS_* later.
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
  if (!process.env.WHATSAPP_API_KEY || !msg.to.phone) {
    return { channel: 'whatsapp', sent: false, reason: 'WhatsApp provider not configured' }
  }
  // TODO: integrate provider (e.g. Twilio / Meta) here.
  // await twilioWhatsApp({ to: msg.to.phone, body: msg.body })
  return { channel: 'whatsapp', sent: false, reason: 'WhatsApp integration pending' }
}

export async function sendSmsChannel(msg: OutboundMessage): Promise<DispatchResult> {
  if (!process.env.SMS_API_KEY || !msg.to.phone) {
    return { channel: 'sms', sent: false, reason: 'SMS provider not configured' }
  }
  // TODO: integrate provider (e.g. Twilio / MessageBird) here.
  return { channel: 'sms', sent: false, reason: 'SMS integration pending' }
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
