import { authenticate } from './lib/auth'
import { NextResponse, type NextRequest } from 'next/server'
import { getPayload } from 'payload'
import payloadConfig from '@/payload.config'
import createIntlMiddleware from 'next-intl/middleware'
import { routing, type AppLocale } from './i18n/routing'

// Proxy (Next 16 edge/node request interception).
//
// Responsibilities, in order:
//  1. INJECT the session token as an `Authorization: JWT …` header for every
//     request that carries the `payload-token` cookie. Payload's auth in this
//     runtime only reads the Authorization header (not the cookie), so without
//     this injection ALL cookie-authenticated requests (Payload REST + our
//     server components) resolve no user → universal 401/403. Injecting the
//     header from the cookie fixes the whole app in one place.
//  2. GATE the Payload Admin panel (/admin) to admin, super_admin, and agent
//     only, with MFA enforcement. Unauthenticated / non-admin users are redirected.
//  3. i18n: route every non-API, non-asset request through next-intl so that
//     `/foo` becomes `/en/foo` (or `/ar/foo`) based on the active locale.

const ADMIN_ROLES = new Set(['admin', 'super_admin', 'agent'])

const intl = createIntlMiddleware(routing)

function isStaticAsset(pathname: string): boolean {
  if (pathname.startsWith('/_next')) return true
  if (pathname.startsWith('/admin/_next')) return true
  if (pathname.startsWith('/admin/assets')) return true
  return /\.[a-z0-9]+$/i.test(pathname)
}

function detectLocale(pathname: string): AppLocale {
  const seg = pathname.split('/').filter(Boolean)[0]
  return (routing.locales as readonly string[]).includes(seg) ? (seg as AppLocale) : 'en'
}

function localize(locale: AppLocale, path: string): string {
  return `/${locale}${path === '/' ? '' : path}`
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl

  if (isStaticAsset(pathname)) return NextResponse.next()

  const token = req.cookies.get('payload-token')?.value
  const locale = detectLocale(pathname)

  // (1) Inject Authorization header from cookie so downstream handlers
  // (Payload REST + payload.auth) resolve the user correctly.
  const headers = new Headers(req.headers)
  if (token) headers.set('Authorization', `JWT ${token}`)

  // (2) API routes: inject auth header but do NOT rewrite for i18n.
  if (pathname.startsWith('/api')) {
    return NextResponse.next({ request: { headers } })
  }

  // (3) Gate /admin (must run BEFORE i18n so /admin is never rewritten to /en/admin).
  if (pathname.startsWith('/admin')) {
    if (!token) {
      const url = req.nextUrl.clone()
      url.pathname = localize(locale, '/login')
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
          url.pathname = localize(locale, '/dashboard/mfa')
          return NextResponse.redirect(url)
        }
        return NextResponse.next({ request: { headers } })
      }

      const url = req.nextUrl.clone()
      if (role === 'agent') url.pathname = localize(locale, '/dashboard/agent')
      else if (role === 'customer') url.pathname = localize(locale, '/dashboard/customer')
      else url.pathname = localize(locale, '/dashboard')
      return NextResponse.redirect(url)
    } catch {
      const url = req.nextUrl.clone()
      url.pathname = localize(locale, '/login')
      return NextResponse.redirect(url)
    }
  }

  // (3) i18n locale routing for everything else.
  const intlResponse = intl(req)

  // Re-inject the Authorization header on the response that next-intl produced.
  if (token) intlResponse.headers.set('Authorization', `JWT ${token}`)
  return intlResponse
}

export const config = {
  // Match everything except Next internals, static files, and media —
  // APIs are now included so the auth-header injection runs for them too.
  matcher: ['/((?!_next|_vercel|media|.*\\..*).*)'],
}