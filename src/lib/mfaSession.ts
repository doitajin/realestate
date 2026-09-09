import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

export const MFA_COOKIE = 'mfa_verified'
export const MFA_ENROLLMENT_COOKIE = 'mfa_enrollment'
export const MFA_MAX_AGE = 8 * 60 * 60
export const MFA_ENROLLMENT_MAX_AGE = 10 * 60
export const mfaCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
}

type MfaUser = { id: string | number; _sid?: string; mfaSecret?: string | null }

export function readCookie(headers: Headers, name: string): string | undefined {
  const value = headers.get('cookie')?.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`))?.slice(name.length + 1)
  try { return value ? decodeURIComponent(value) : undefined } catch { return undefined }
}

function binding(user: MfaUser) {
  if (!user._sid) throw new Error('A valid Payload session is required')
  return {
    uid: String(user.id),
    sid: user._sid,
    factor: createHash('sha256').update(user.mfaSecret || '').digest('hex'),
  }
}

function key(secret: string, purpose: string) {
  if (!secret) throw new Error('Payload secret is required')
  return createHmac('sha256', secret).update(`realestate:mfa:${purpose}:v1`).digest()
}

function matches(value: Record<string, unknown>, user: MfaUser, now: number, maxAge: number) {
  const expected = binding(user)
  return value.uid === expected.uid && value.sid === expected.sid && value.factor === expected.factor &&
    typeof value.iat === 'number' && typeof value.exp === 'number' &&
    value.iat <= now && value.exp > now && value.exp - value.iat === maxAge
}

export function createMfaProof(user: MfaUser, secret: string, now = Math.floor(Date.now() / 1000)) {
  const data = Buffer.from(JSON.stringify({ ...binding(user), iat: now, exp: now + MFA_MAX_AGE })).toString('base64url')
  const signature = createHmac('sha256', key(secret, 'proof')).update(data).digest('base64url')
  return `${data}.${signature}`
}

export function verifyMfaProof(proof: string | undefined, user: MfaUser, secret: string, now = Math.floor(Date.now() / 1000)) {
  try {
    if (!proof || proof.length > 2048) return false
    const [data, signature, extra] = proof.split('.')
    if (!data || !signature || extra !== undefined) return false
    const expected = createHmac('sha256', key(secret, 'proof')).update(data).digest()
    const actual = Buffer.from(signature, 'base64url')
    return actual.length === expected.length && timingSafeEqual(actual, expected) &&
      matches(JSON.parse(Buffer.from(data, 'base64url').toString()), user, now, MFA_MAX_AGE)
  } catch { return false }
}

export function isMfaVerified(user: MfaUser, headers: Headers, secret: string) {
  return verifyMfaProof(readCookie(headers, MFA_COOKIE), user, secret)
}

// Enrollment is encrypted as well as authenticated: it is never an active factor
// until the verification route commits it to the user record.
export function createMfaEnrollment(user: MfaUser, totpSecret: string, secret: string, now = Math.floor(Date.now() / 1000)) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key(secret, 'enrollment'), iv)
  const plaintext = JSON.stringify({ ...binding(user), secret: totpSecret, iat: now, exp: now + MFA_ENROLLMENT_MAX_AGE })
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString('base64url')
}

export function readMfaEnrollment(headers: Headers, user: MfaUser, secret: string, now = Math.floor(Date.now() / 1000)): string | null {
  try {
    const cookie = readCookie(headers, MFA_ENROLLMENT_COOKIE)
    if (!cookie || cookie.length > 2048) return null
    const data = Buffer.from(cookie, 'base64url')
    const decipher = createDecipheriv('aes-256-gcm', key(secret, 'enrollment'), data.subarray(0, 12))
    decipher.setAuthTag(data.subarray(12, 28))
    const value = JSON.parse(Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString())
    return matches(value, user, now, MFA_ENROLLMENT_MAX_AGE) && typeof value.secret === 'string' ? value.secret : null
  } catch { return null }
}

export function isSameOriginRequest(req: Request) {
  const origin = req.headers.get('origin')
  return req.headers.get('sec-fetch-site') !== 'cross-site' && (!origin || origin === new URL(req.url).origin)
}
