import { NextRequest, NextResponse } from 'next/server'
import { getAuthContext, guardMutationOrigin } from '@/lib/auth'
import { eraseCustomerAccount } from '@/lib/repo'
import { clearAuthCookies } from '@/lib/security'

export async function POST(req: NextRequest) {
  const csrfErr = guardMutationOrigin(req)
  if (csrfErr) return csrfErr

  const ctx = await getAuthContext(req)
  if (!ctx) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  }
  if (ctx.user.role !== 'customer') {
    return NextResponse.json(
      { error: 'Staff and agent accounts must be offboarded by a Super Admin.' },
      { status: 403 },
    )
  }

  const result = await eraseCustomerAccount(ctx.user.id, ctx.user.name.en)
  if (!result) {
    return NextResponse.json({ error: 'Account could not be erased' }, { status: 400 })
  }

  const res = NextResponse.json({
    ok: true,
    reference: result.reference,
    deletionRequestedAt: result.deletionRequestedAt,
    graceDays: 30,
  })
  clearAuthCookies(res, req)
  return res
}
