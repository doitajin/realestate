import { NextRequest, NextResponse } from 'next/server'
import { getAuthContext } from '@/lib/auth'
import { isAdminClaimRequired } from '@/lib/repo'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const [ctx, adminClaimRequired] = await Promise.all([
    getAuthContext(req),
    isAdminClaimRequired(),
  ])

  return NextResponse.json({
    user: ctx ? ctx.user : null,
    mfaVerified: ctx ? ctx.mfaVerified : false,
    adminClaimRequired,
  })
}
