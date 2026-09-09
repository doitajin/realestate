import { randomBytes } from 'crypto'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { sendEmail, buildVerificationEmail } from '@/lib/email'
import { getServerUrl } from '@/lib/serverUrl'

/**
 * Custom email-verification flow (spec §2 email verification) built on top of
 * Payload auth. We own the token + expiry so the logic is fully testable and
 * provider-gated: email is sent via lib/email (real SMTP when configured, safe
 * no-op in dev/test). The browser is never trusted with the token.
 */

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 // 24h

export async function issueVerificationToken(email: string): Promise<string> {
  const payload = await getPayload({ config: await config })
  const existing = await payload.find({
    collection: 'users',
    where: { email: { equals: email } },
    limit: 1,
    overrideAccess: true,
  })
  const user = existing.docs[0] as any
  if (!user) throw new Error('No user found for this email.')
  const token = randomBytes(24).toString('hex')
  const expires = new Date(Date.now() + TOKEN_TTL_MS)
  await payload.update({
    collection: 'users',
    id: user.id,
    data: {
      emailVerificationToken: token,
      emailVerificationExpires: expires.toISOString(),
    },
    overrideAccess: true,
  })
  return token
}

export async function sendVerificationToEmail(email: string, name?: string): Promise<void> {
  const token = await issueVerificationToken(email)
  const base = getServerUrl()
  const url = `${base}/verify-email?token=${token}`
  const { html, text } = buildVerificationEmail(url)
  await sendEmail({
    to: email,
    subject: 'Verify your email — RealEstate Oman',
    html,
    text,
  })
}

export async function verifyToken(token: string): Promise<boolean> {
  const payload = await getPayload({ config: await config })
  const users = await payload.find({
    collection: 'users',
    where: {
      and: [
        { emailVerificationToken: { equals: token } },
        { emailVerificationExpires: { greater_than: new Date().toISOString() } },
      ],
    },
    limit: 1,
    overrideAccess: true,
  })
  const user = users.docs[0] as any
  if (!user) return false
  await payload.update({
    collection: 'users',
    id: user.id,
    data: {
      emailVerified: true,
      emailVerificationToken: null,
      emailVerificationExpires: null,
    },
    overrideAccess: true,
  })
  return true
}
