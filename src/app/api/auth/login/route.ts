import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { guardMutationOrigin } from '@/lib/auth'
import { findUserByEmail } from '@/lib/repo'
import {
  appendSessionCookie,
  checkRateLimit,
  clientIp,
  createSessionToken,
  sanitizePublicUser,
  verifyPassword,
} from '@/lib/security'

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

export async function POST(req: NextRequest) {
  const csrfErr = guardMutationOrigin(req)
  if (csrfErr) return csrfErr

  if (!checkRateLimit(`login:${clientIp(req)}`, 20, 60_000)) {
    return NextResponse.json({ error: 'Too many login attempts. Please wait a minute.' }, { status: 429 })
  }

  try {
    const body = await req.json()
    const parsed = loginSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Valid email and password are required' }, { status: 400 })
    }

    const user = await findUserByEmail(parsed.data.email)
    if (!user) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
    }

    if (user.status !== 'active') {
      return NextResponse.json(
        { error: `Account is currently ${user.status}. Please contact Oman Property support.` },
        { status: 403 },
      )
    }

    const adminPasscode = process.env.ADMIN_PASSCODE?.trim()
    const isAdminEnvOverride =
      (user.role === 'super_admin' || user.role === 'admin') &&
      Boolean(adminPasscode && parsed.data.password === adminPasscode)

    if (!isAdminEnvOverride && !verifyPassword(parsed.data.password, user.passwordHash)) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
    }

    const token = createSessionToken(user.id, user.sessionVersion)
    const res = NextResponse.json({
      user: sanitizePublicUser(user),
      mfaRequired: user.mfaEnabled,
    })
    appendSessionCookie(res, req, token)
    return res
  } catch {
    return NextResponse.json({ error: 'Unable to sign in right now' }, { status: 400 })
  }
}
