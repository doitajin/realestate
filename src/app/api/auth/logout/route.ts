import { NextRequest, NextResponse } from 'next/server'
import { guardMutationOrigin } from '@/lib/auth'
import { clearAuthCookies } from '@/lib/security'

export async function POST(req: NextRequest) {
  const csrfErr = guardMutationOrigin(req)
  if (csrfErr) return csrfErr

  const res = NextResponse.json({ ok: true })
  clearAuthCookies(res, req)
  return res
}
