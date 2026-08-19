import { authenticate } from '../../../../../../lib/auth'
import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { generateBase32Secret } from '@/lib/totp'

// Generate a TOTP secret and store it on the current admin/super_admin user.
// MFA is only "active" after the user verifies a code (handled separately).
export async function POST(req: NextRequest) {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, req.headers as any)
  if (!user || (user.role !== 'super_admin' && user.role !== 'admin')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const secret = generateBase32Secret(20)
  await payload.update({
    collection: 'users' as any,
    id: user.id as any,
    data: { mfaSecret: secret, mfaEnabled: true } as any,
    overrideAccess: true,
  })
  return NextResponse.json({ ok: true, secret })
}
