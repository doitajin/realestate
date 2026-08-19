import { NextResponse } from 'next/server'
import { verifyToken } from '@/lib/verification'

/**
 * Email verification callback. The token comes from the link in the branded
 * verification email. Verification is resolved server-side via lib/verification;
 * the browser is never trusted with the flag flip.
 */
export const POST = async (request: Request) => {
  let token: string | undefined
  try {
    const body = await request.json()
    token = body?.token
  } catch {
    /* fall through to query param */
  }
  if (!token) {
    const url = new URL(request.url)
    token = url.searchParams.get('token') ?? undefined
  }
  if (!token) {
    return NextResponse.json({ error: 'Verification token is required.' }, { status: 400 })
  }

  try {
    const ok = await verifyToken(token)
    if (!ok) {
      return NextResponse.json(
        { error: 'Invalid or expired verification token.' },
        { status: 400 },
      )
    }
    return NextResponse.json({ verified: true })
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? 'Verification failed.' },
      { status: 400 },
    )
  }
}
