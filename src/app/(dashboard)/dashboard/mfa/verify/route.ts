import { authenticate } from '../../../../../lib/auth'
import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { verifyTOTP } from '@/lib/totp'

// Verify a TOTP code for the logged-in admin/super_admin. On success, set a
// short-lived `mfa_verified` cookie so the dashboard/admin area stays
// accessible without re-prompting on every navigation.
export async function POST(req: NextRequest) {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, req.headers as any)
  if (!user || (user.role !== 'super_admin' && user.role !== 'admin')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (!user.mfaEnabled || !user.mfaSecret) {
    return NextResponse.json({ error: 'MFA is not enabled for this account' }, { status: 400 })
  }
  const { token } = await req.json().catch(() => ({ token: '' }))
  const ok = await verifyTOTP(user.mfaSecret as string, token as string)
  if (!ok) {
    return NextResponse.json({ error: 'Invalid code' }, { status: 401 })
  }
  const res = NextResponse.json({ ok: true })
  res.cookies.set('mfa_verified', String(user.id), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 8, // 8h
  })
  return res
}
