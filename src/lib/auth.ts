import { NextRequest, NextResponse } from 'next/server'
import { findUserById } from './repo'
import {
  MFA_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  type SessionPayload,
  sanitizePublicUser,
  verifySameOrigin,
  verifyToken,
} from './security'
import type { StoredUserRecord, UserAccount, UserRole } from './types'

export interface AuthContext {
  user: UserAccount
  raw: StoredUserRecord
  mfaVerified: boolean
}

export async function getAuthContext(req: NextRequest): Promise<AuthContext | null> {
  const sessionCookie = req.cookies.get(SESSION_COOKIE_NAME)?.value
  const payload = verifyToken<SessionPayload>(sessionCookie)
  if (!payload || typeof payload.uid !== 'number') return null

  const user = await findUserById(payload.uid)
  if (!user || user.status !== 'active') return null
  if (user.sessionVersion !== payload.sv) return null

  const mfaCookie = req.cookies.get(MFA_COOKIE_NAME)?.value
  const mfaPayload = verifyToken<{ uid: number; sv: number; mfa: boolean; exp?: number }>(mfaCookie)
  const mfaVerified =
    !user.mfaEnabled ||
    Boolean(mfaPayload && mfaPayload.mfa && mfaPayload.uid === user.id && mfaPayload.sv === user.sessionVersion)

  return {
    user: sanitizePublicUser(user),
    raw: user,
    mfaVerified,
  }
}

export function requireRole(
  ctx: AuthContext | null,
  roles: UserRole[],
): { ok: true; ctx: AuthContext } | { ok: false; response: NextResponse } {
  if (!ctx) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Authentication required' }, { status: 401 }),
    }
  }
  if (!roles.includes(ctx.user.role)) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Insufficient permissions for this action' }, { status: 403 }),
    }
  }
  if ((ctx.user.role === 'admin' || ctx.user.role === 'super_admin') && !ctx.mfaVerified) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'MFA verification required', mfaRequired: true }, { status: 403 }),
    }
  }
  return { ok: true, ctx }
}

export function guardMutationOrigin(req: NextRequest): NextResponse | null {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: 'Cross-site mutation rejected' }, { status: 403 })
  }
  return null
}
