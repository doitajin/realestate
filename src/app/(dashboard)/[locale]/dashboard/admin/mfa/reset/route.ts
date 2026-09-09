import { authenticateFirstFactor } from '@/lib/auth'
import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { isMfaVerified, isSameOriginRequest, MFA_COOKIE, MFA_ENROLLMENT_COOKIE } from '@/lib/mfaSession'

// Reset or disable 2FA for the current admin/super_admin user.
// Clears the secret, sets mfaEnabled to false, and deletes the mfa_verified cookie.
export async function POST(req: NextRequest) {
  if (!isSameOriginRequest(req)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const payload = await getPayload({ config: await config })
  const { user } = await authenticateFirstFactor(payload, req.headers)
  if (!user || (user.role !== 'super_admin' && user.role !== 'admin')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (user.mfaEnabled && !isMfaVerified(user, req.headers, payload.secret)) {
    return NextResponse.json({ error: 'Second-factor verification required.' }, { status: 403 })
  }
  await payload.update({
    collection: 'users' as any,
    id: user.id as any,
    data: { mfaSecret: null, mfaEnabled: false, sessions: user.sessions.filter((session: { id: string }) => session.id === user._sid) } as any,
    overrideAccess: true,
  })

  const res = NextResponse.json({ ok: true, message: 'Two-Factor Authentication has been reset.' })
  res.cookies.delete(MFA_COOKIE)
  res.cookies.delete(MFA_ENROLLMENT_COOKIE)
  return res
}
