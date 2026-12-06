import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { guardMutationOrigin } from '@/lib/auth'
import { appendAuditLog, claimAdminPassword, isAdminClaimRequired } from '@/lib/repo'
import {
  appendSessionCookie,
  checkRateLimit,
  clientIp,
  createSessionToken,
  hashPassword,
  sanitizePublicUser,
} from '@/lib/security'

const claimSchema = z.object({
  name: z.string().min(2).optional(),
  password: z.string().min(8, 'Admin password must be at least 8 characters'),
})

export async function POST(req: NextRequest) {
  const csrfErr = guardMutationOrigin(req)
  if (csrfErr) return csrfErr

  if (!checkRateLimit(`claim-admin:${clientIp(req)}`, 10, 60_000)) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
  }

  const required = await isAdminClaimRequired()
  if (!required) {
    return NextResponse.json({ error: 'Admin account is already claimed' }, { status: 409 })
  }

  try {
    const body = await req.json()
    const parsed = claimSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid password' },
        { status: 400 },
      )
    }

    const claimed = await claimAdminPassword(hashPassword(parsed.data.password), parsed.data.name)
    if (!claimed) {
      return NextResponse.json({ error: 'Admin account is already claimed' }, { status: 409 })
    }

    await appendAuditLog({
      actorName: claimed.name.en,
      actorRole: claimed.role,
      action: 'admin_credentials_claimed',
      resource: 'users',
      resourceId: String(claimed.id),
      summary: 'First-run administrator password claimed',
    })

    const token = createSessionToken(claimed.id, claimed.sessionVersion)
    const res = NextResponse.json({ user: sanitizePublicUser(claimed) }, { status: 201 })
    appendSessionCookie(res, req, token)
    return res
  } catch {
    return NextResponse.json({ error: 'Unable to claim admin credentials' }, { status: 400 })
  }
}
