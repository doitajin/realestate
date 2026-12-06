import { NextRequest, NextResponse } from 'next/server'
import { getAuthContext, guardMutationOrigin } from '@/lib/auth'
import { appendAuditLog, updateUserMfa } from '@/lib/repo'
import { appendMfaCookie, createMfaToken } from '@/lib/security'
import { buildOtpAuthUri, generateBase32Secret, verifyTotpCode } from '@/lib/totp'

export async function POST(req: NextRequest) {
  const csrfErr = guardMutationOrigin(req)
  if (csrfErr) return csrfErr

  const ctx = await getAuthContext(req)
  if (!ctx) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  }
  if (ctx.user.role !== 'admin' && ctx.user.role !== 'super_admin') {
    return NextResponse.json({ error: 'MFA enrollment is reserved for staff accounts' }, { status: 403 })
  }

  const body = (await req.json()) as {
    action?: 'enroll' | 'verify' | 'disable'
    code?: string
  }

  if (body.action === 'enroll') {
    const secret = generateBase32Secret()
    await updateUserMfa(ctx.user.id, false, secret)
    return NextResponse.json({
      secret,
      otpauthUri: buildOtpAuthUri(ctx.user.email, secret),
    })
  }

  if (body.action === 'verify') {
    const secret = ctx.raw.mfaSecret
    if (!secret || !body.code) {
      return NextResponse.json({ error: 'Verification code is required' }, { status: 400 })
    }
    const valid = await verifyTotpCode(secret, body.code)
    if (!valid) {
      return NextResponse.json({ error: 'Invalid or expired 6-digit TOTP code' }, { status: 400 })
    }
    await updateUserMfa(ctx.user.id, true, secret)
    await appendAuditLog({
      actorName: ctx.user.name.en,
      actorRole: ctx.user.role,
      action: 'mfa_verified',
      resource: 'users',
      resourceId: String(ctx.user.id),
      summary: 'Verified TOTP MFA factor',
    })
    const res = NextResponse.json({ ok: true, mfaVerified: true })
    appendMfaCookie(res, req, createMfaToken(ctx.user.id, ctx.raw.sessionVersion))
    return res
  }

  if (body.action === 'disable') {
    if (!ctx.mfaVerified) {
      return NextResponse.json({ error: 'Verify your MFA factor first' }, { status: 403 })
    }
    await updateUserMfa(ctx.user.id, false, null)
    await appendAuditLog({
      actorName: ctx.user.name.en,
      actorRole: ctx.user.role,
      action: 'mfa_disabled',
      resource: 'users',
      resourceId: String(ctx.user.id),
      summary: 'Reset TOTP MFA factor',
    })
    return NextResponse.json({ ok: true, mfaEnabled: false })
  }

  return NextResponse.json({ error: 'Unsupported MFA action' }, { status: 400 })
}
