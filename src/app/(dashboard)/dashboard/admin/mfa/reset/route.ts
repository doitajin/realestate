import { authenticate } from '../../../../../../lib/auth'
import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'

// Reset or disable 2FA for the current admin/super_admin user.
// Clears the secret, sets mfaEnabled to false, and deletes the mfa_verified cookie.
export async function POST(req: NextRequest) {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, req.headers as any)
  if (!user || (user.role !== 'super_admin' && user.role !== 'admin')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  await payload.update({
    collection: 'users' as any,
    id: user.id as any,
    data: { mfaSecret: null, mfaEnabled: false } as any,
    overrideAccess: true,
  })

  const res = NextResponse.json({ ok: true, message: 'Two-Factor Authentication has been reset.' })
  res.cookies.delete('mfa_verified')
  return res
}
