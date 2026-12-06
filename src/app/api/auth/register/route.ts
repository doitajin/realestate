import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { guardMutationOrigin } from '@/lib/auth'
import { createUser, findUserByEmail, recordConsent } from '@/lib/repo'
import {
  appendSessionCookie,
  checkRateLimit,
  clientIp,
  createSessionToken,
  hashPassword,
  sanitizePublicUser,
} from '@/lib/security'

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(6).optional(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  preferredLanguage: z.enum(['en', 'ar']).default('en'),
  privacyAccepted: z.boolean().refine((v) => v === true, {
    message: 'Consent to the Oman PDPL Privacy Notice is required',
  }),
})

export async function POST(req: NextRequest) {
  const csrfErr = guardMutationOrigin(req)
  if (csrfErr) return csrfErr

  if (!checkRateLimit(`register:${clientIp(req)}`, 15, 60_000)) {
    return NextResponse.json({ error: 'Too many registration requests' }, { status: 429 })
  }

  try {
    const body = await req.json()
    const parsed = registerSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid registration data' },
        { status: 400 },
      )
    }

    const existing = await findUserByEmail(parsed.data.email)
    if (existing) {
      return NextResponse.json({ error: 'An account with this email already exists' }, { status: 409 })
    }

    const passwordHash = hashPassword(parsed.data.password)
    const user = await createUser({
      nameEn: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone || '',
      role: 'customer',
      status: 'active',
      passwordHash,
      preferredLanguage: parsed.data.preferredLanguage,
    })

    await recordConsent({
      email: user.email,
      purpose: 'essential',
      granted: true,
      source: 'registration',
    })

    const token = createSessionToken(user.id, user.sessionVersion)
    const res = NextResponse.json({ user: sanitizePublicUser(user) }, { status: 201 })
    appendSessionCookie(res, req, token)
    return res
  } catch {
    return NextResponse.json({ error: 'Unable to complete registration' }, { status: 400 })
  }
}
