import { NextResponse, type NextRequest } from 'next/server'
import { getPayload } from 'payload'
import payloadConfig from '@/payload.config'

// Gate the Payload Admin panel (/admin) to admin + super_admin only.
// We delegate token/session verification to Payload itself (payload.auth)
// rather than hand-rolling JWT verification, so there is no secret mismatch
// and the resolved `role` is authoritative. Unauthenticated or non-admin
// users are redirected to their dashboard. If Payload is unavailable
// (e.g. DB down) we fail closed to /login.

const ADMIN_ROLES = new Set(['admin', 'super_admin'])

function isStaticAsset(pathname: string): boolean {
  if (pathname.startsWith('/admin/_next')) return true
  if (pathname.startsWith('/admin/assets')) return true
  return /\.[a-z0-9]+$/i.test(pathname)
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl

  if (isStaticAsset(pathname)) return NextResponse.next()

  const token = req.cookies.get('payload-token')?.value
  if (!token) {
    const url = req.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  try {
    const payload = await getPayload({ config: payloadConfig })
    const { user } = await payload.auth({ headers: req.headers as any })
    const role = (user as any)?.role

    if (role && ADMIN_ROLES.has(role)) {
      // MFA enforcement (spec §44, §68): if enabled, require a verified session.
      const mfaCookie = req.cookies.get('mfa_verified')?.value
      if ((user as any).mfaEnabled && mfaCookie !== String((user as any).id)) {
        const url = req.nextUrl.clone()
        url.pathname = '/dashboard/mfa'
        return NextResponse.redirect(url)
      }
      return NextResponse.next()
    }

    const url = req.nextUrl.clone()
    if (role === 'agent') url.pathname = '/dashboard/agent'
    else if (role === 'customer') url.pathname = '/dashboard/customer'
    else url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  } catch {
    // Payload unavailable (e.g. DB down): fail closed to login.
    const url = req.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }
}

export const config = {
  matcher: ['/admin/:path*'],
}
