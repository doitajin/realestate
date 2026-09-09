import { NextResponse } from 'next/server'
import { getPayload, createLocalReq, logoutOperation } from 'payload'
import config from '@/payload.config'
import { authenticateFirstFactor } from '@/lib/auth'
import { isSameOriginRequest, MFA_COOKIE, MFA_ENROLLMENT_COOKIE } from '@/lib/mfaSession'
import { getServerUrl } from '@/lib/serverUrl'

export const POST = async (request: Request) => {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const payload = await getPayload({ config: await config })
  const { user } = await authenticateFirstFactor(payload, request.headers)
  if (user) {
    const req = await createLocalReq({ user }, payload)
    await logoutOperation({ collection: payload.collections.users, req })
  }
  // Resolve the origin at request time: `NEXT_PUBLIC_SERVER_URL` is inlined at
  // build time, so a Docker image deployed elsewhere would redirect to localhost.
  const res = NextResponse.redirect(new URL('/login', getServerUrl()), { status: 303 })
  // Clear the Payload auth cookie (collection is `users`).
  res.cookies.delete('payload-token')
  res.cookies.delete(MFA_COOKIE)
  res.cookies.delete(MFA_ENROLLMENT_COOKIE)
  return res
}
