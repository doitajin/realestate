import nodemailer from 'nodemailer'
import type { Transporter } from 'nodemailer'
import { BRAND_FROM_EMAIL } from '@/lib/brand'

/**
 * Env-driven email transport.
 *
 * Real SMTP delivery is used only when all of SMTP_HOST / SMTP_USER /
 * SMTP_PASSWORD / SMTP_FROM are present. Otherwise (local dev, CI, tests)
 * the send is a safe no-op that logs the message and returns `sent: false`
 * so callers can still exercise the full token/link logic without a mailbox.
 *
 * This satisfies the spec's "do not trust the browser / do not expose raw
 * docs" rule: email is always built server-side from sanitized inputs.
 */

export type EmailMessage = {
  to: string
  subject: string
  html: string
  text?: string
}

export const isEmailConfigured = (): boolean => {
  return Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD && process.env.SMTP_FROM,
  )
}

let transporter: Transporter | null = null

function getTransporter(): Transporter | null {
  if (!isEmailConfigured()) return null
  if (transporter) return transporter
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: process.env.SMTP_SECURE === 'true' || Number(process.env.SMTP_PORT ?? 587) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD,
    },
    // Notification sends happen inside create/update hooks (leads, viewings,
    // saved-search alerts). An unreachable SMTP server must fail fast instead
    // of blocking every request for minutes on the default socket timeout.
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 30_000,
  })
  return transporter
}

export async function sendEmail(msg: EmailMessage): Promise<{ sent: boolean; reason?: string }> {
  const from = process.env.SMTP_FROM ?? BRAND_FROM_EMAIL
  const transport = getTransporter()

  if (!transport) {
    // Safe no-op: keep the link in server logs for local verification.
    console.info(
      `[email:noop] to=${msg.to} subject="${msg.subject}"\n${
        msg.text ?? ''
      }`,
    )
    return { sent: false, reason: 'SMTP not configured' }
  }

  try {
    await transport.sendMail({ from, to: msg.to, subject: msg.subject, html: msg.html, text: msg.text })
    return { sent: true }
  } catch (err) {
    console.error('[email] send failed:', (err as Error)?.message)
    return { sent: false, reason: (err as Error)?.message ?? 'send error' }
  }
}

const BRAND = 'RealEstate Oman'

export function baseTemplate(title: string, bodyHtml: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8" /><title>${title}</title></head>
<body style="margin:0;background:#f3f4f6;font-family:system-ui,Arial,sans-serif;color:#111827;">
  <div style="max-width:520px;margin:24px auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.1);">
    <div style="background:#0f766e;color:#fff;padding:18px 24px;font-size:18px;font-weight:700;">${BRAND}</div>
    <div style="padding:24px;">${bodyHtml}</div>
    <div style="padding:16px 24px;color:#6b7280;font-size:12px;border-top:1px solid #e5e7eb;">If you did not request this, you can safely ignore this email.</div>
  </div>
</body></html>`
}

export function buildResetEmail(resetUrl: string): { html: string; text: string } {
  const html = baseTemplate(
    'Reset your password',
    `<h2 style="margin-top:0;">Reset your password</h2>
     <p>We received a request to reset your password. This link expires in 1 hour.</p>
     <p><a href="${resetUrl}" style="display:inline-block;background:#0f766e;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;">Reset password</a></p>
     <p style="color:#6b7280;font-size:13px;">Or paste this link: ${resetUrl}</p>`,
  )
  return { html, text: `Reset your password: ${resetUrl}` }
}

export function buildVerificationEmail(verifyUrl: string): { html: string; text: string } {
  const html = baseTemplate(
    'Verify your email',
    `<h2 style="margin-top:0;">Confirm your email address</h2>
     <p>Welcome to ${BRAND}. Please verify your email to activate your account.</p>
     <p><a href="${verifyUrl}" style="display:inline-block;background:#0f766e;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;">Verify email</a></p>
     <p style="color:#6b7280;font-size:13px;">Or paste this link: ${verifyUrl}</p>`,
  )
  return { html, text: `Verify your email: ${verifyUrl}` }
}
