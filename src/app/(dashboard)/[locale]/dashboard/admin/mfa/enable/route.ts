import { authenticateFirstFactor } from '@/lib/auth'
import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { generateBase32Secret } from '@/lib/totp'
import { createMfaEnrollment, isMfaVerified, isSameOriginRequest, MFA_ENROLLMENT_COOKIE, MFA_ENROLLMENT_MAX_AGE, mfaCookieOptions } from '@/lib/mfaSession'

// Generate a TOTP secret and store it on the current admin/super_admin user.
// MFA is only "active" after the user verifies a code (handled separately).
export async function POST(req: NextRequest) {
  if (!isSameOriginRequest(req)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const payload = await getPayload({ config: await config })
  const { user } = await authenticateFirstFactor(payload, req.headers)
  if (!user || (user.role !== 'super_admin' && user.role !== 'admin')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (user.mfaEnabled && !isMfaVerified(user, req.headers, payload.secret)) {
    return NextResponse.json({ error: 'Verify your current second factor before replacing it.' }, { status: 403 })
  }
  const secret = generateBase32Secret(20)
  const res = NextResponse.json({ ok: true, secret }, { headers: { 'Cache-Control': 'no-store' } })
  res.cookies.set(MFA_ENROLLMENT_COOKIE, createMfaEnrollment(user, secret, payload.secret), {
    ...mfaCookieOptions, maxAge: MFA_ENROLLMENT_MAX_AGE,
  })
  return res
}
