import { authenticate } from './lib/auth'
import { NextResponse, type NextRequest } from 'next/server'
import { getPayload } from 'payload'
import payloadConfig from '@/payload.config'

// Proxy (Next 16 edge/node request interception).
//
// Two responsibilities:
//  1. INJECT the session token as an `Authorization: JWT …` header for every
//     request that carries the `payload-token` cookie. Payload's auth in this
//     runtime only reads the Authorization header (not the cookie), so without
//     this injection ALL cookie-authenticated requests (Payload REST + our
//     server components) resolve no user → universal 401/403. Injecting the
//     header from the cookie fixes the whole app in one place.
//  2. GATE the Payload Admin panel (/admin) to admin, super_admin, and agent only, with
//     MFA enforcement. Unauthenticated / non-admin users are redirected.

const ADMIN_ROLES = new Set(['admin', 'super_admin', 'agent'])

function isStaticAsset(pathname: string): boolean {
  if (pathname.startsWith('/admin/_next')) return true
  if (pathname.startsWith('/admin/assets')) return true
  return /\.[a-z0-9]+$/i.test(pathname)
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl

  if (isStaticAsset(pathname)) return NextResponse.next()

  const token = req.cookies.get('payload-token')?.value

  // (1) Inject Authorization header from cookie so downstream handlers
  // (Payload REST + payload.auth) resolve the user correctly.
  const headers = new Headers(req.headers)
  if (token) headers.set('Authorization', `JWT ${token}`)

  // (2) Gate /admin.
  if (pathname.startsWith('/admin')) {
    if (!token) {
      const url = req.nextUrl.clone()
      url.pathname = '/login'
      return NextResponse.redirect(url)
    }
    try {
      const payload = await getPayload({ config: payloadConfig })
      const { user } = await authenticate(payload, headers as any)
      const role = (user as any)?.role

      if (role && ADMIN_ROLES.has(role)) {
        const mfaCookie = req.cookies.get('mfa_verified')?.value
        if ((user as any).mfaEnabled && mfaCookie !== String((user as any).id)) {
          const url = req.nextUrl.clone()
          url.pathname = '/dashboard/mfa'
          return NextResponse.redirect(url)
        }
        return NextResponse.next({ request: { headers } })
      }

      const url = req.nextUrl.clone()
      if (role === 'agent') url.pathname = '/dashboard/agent'
      else if (role === 'customer') url.pathname = '/dashboard/customer'
      else url.pathname = '/dashboard'
      return NextResponse.redirect(url)
    } catch {
      const url = req.nextUrl.clone()
      url.pathname = '/login'
      return NextResponse.redirect(url)
    }
  }

  // Non-admin routes: forward with the injected Authorization header.
  return NextResponse.next({ request: { headers } })
}

export const config = {
  matcher: ['/admin/:path*', '/api/:path*', '/dashboard/:path*'],
}
