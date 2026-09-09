import { authenticateFirstFactor } from '@/lib/auth'
import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { verifyTOTP } from '@/lib/totp'
import { createMfaProof, isMfaVerified, isSameOriginRequest, readMfaEnrollment, MFA_COOKIE, MFA_ENROLLMENT_COOKIE, MFA_MAX_AGE, mfaCookieOptions } from '@/lib/mfaSession'

// Verify a TOTP code for the logged-in admin/super_admin. On success, set a
// short-lived `mfa_verified` cookie so the dashboard/admin area stays
// accessible without re-prompting on every navigation.
export async function POST(req: NextRequest) {
  if (!isSameOriginRequest(req)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const payload = await getPayload({ config: await config })
  const { user } = await authenticateFirstFactor(payload, req.headers)
  if (!user || (user.role !== 'super_admin' && user.role !== 'admin')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const body = await req.json().catch(() => null)
  const enrollment = body?.enrollment === true
  if (enrollment && user.mfaEnabled && !isMfaVerified(user, req.headers, payload.secret)) {
    return NextResponse.json({ error: 'Verify your current second factor before replacing it.' }, { status: 403 })
  }
  const secret = enrollment ? readMfaEnrollment(req.headers, user, payload.secret) : user.mfaEnabled && user.mfaSecret
  if (!secret) {
    return NextResponse.json({ error: 'MFA is not enabled for this account' }, { status: 400 })
  }
  const ok = await verifyTOTP(secret, body?.token)
  if (!ok) {
    return NextResponse.json({ error: 'Invalid code' }, { status: 401 })
  }
  if (enrollment) {
    await payload.update({
      collection: 'users', id: user.id, overrideAccess: true,
      data: { mfaSecret: secret, mfaEnabled: true, sessions: user.sessions.filter((session: { id: string }) => session.id === user._sid) },
    })
  }
  const res = NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } })
  res.cookies.set(MFA_COOKIE, createMfaProof({ ...user, mfaSecret: secret }, payload.secret), {
    ...mfaCookieOptions,
    maxAge: MFA_MAX_AGE,
  })
  res.cookies.delete(MFA_ENROLLMENT_COOKIE)
  return res
}
