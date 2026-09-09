import { authenticateFirstFactor, authHeaders } from './lib/auth'
import { isMfaVerified } from './lib/mfaSession'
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

/* ---------- Rate limiting (in-memory, per instance) ---------- */
const RATE_LIMIT = 60 // requests per window
const WINDOW_MS = 60_000

type Bucket = { count: number; resetAt: number }
const buckets = new Map<string, Bucket>()

const PUBLIC_API_PREFIXES = [
  '/api/ai',
  '/api/enquiries',
  '/api/viewings',
  '/api/reviews',
  '/api/contact',
  '/api/auth',
  '/api/agent',
]

function rateLimit(ip: string): { ok: boolean; retryAfter: number } {
  const now = Date.now()
  const rec = buckets.get(ip)
  if (!rec || rec.resetAt <= now) {
    buckets.set(ip, { count: 1, resetAt: now + WINDOW_MS })
    return { ok: true, retryAfter: 0 }
  }
  if (rec.count >= RATE_LIMIT) {
    return { ok: false, retryAfter: Math.ceil((rec.resetAt - now) / 1000) }
  }
  rec.count += 1
  return { ok: true, retryAfter: 0 }
}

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

function applySecurityHeaders(res: NextResponse) {
  res.headers.set('X-Content-Type-Options', 'nosniff')
  res.headers.set('X-Frame-Options', 'SAMEORIGIN')
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)')
  res.headers.set('X-XSS-Protection', '1; mode=block')
  if (process.env.NODE_ENV === 'production') {
    res.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload')
  }
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl

  if (isStaticAsset(pathname)) return NextResponse.next()

  const token = req.cookies.get('payload-token')?.value
  const locale = detectLocale(pathname)

  const headers = authHeaders(req.headers)

  if (pathname.startsWith('/api')) {
    // Rate-limit public API surface only.
    if (PUBLIC_API_PREFIXES.some((p) => pathname.startsWith(p))) {
      const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
      const { ok, retryAfter } = rateLimit(ip)
      if (!ok) {
        return new NextResponse(
          JSON.stringify({ error: 'Too many requests. Please slow down and try again.' }),
          {
            status: 429,
            headers: {
              'content-type': 'application/json',
              'retry-after': String(retryAfter),
            },
          },
        )
      }
    }
    const res = NextResponse.next({ request: { headers } })
    applySecurityHeaders(res)
    return res
  }

  if (pathname.startsWith('/admin')) {
    if (!token) {
      const url = req.nextUrl.clone()
      url.pathname = localize(locale, '/login')
      const res = NextResponse.redirect(url)
      applySecurityHeaders(res)
      return res
    }
    try {
      const payload = await getPayload({ config: payloadConfig })
      const { user } = await authenticateFirstFactor(payload, headers)
      const role = (user as any)?.role

      if (role && ADMIN_ROLES.has(role)) {
        if (user.mfaEnabled && !isMfaVerified(user, headers, payload.secret)) {
          const url = req.nextUrl.clone()
          url.pathname = localize(locale, '/dashboard/mfa')
          const res = NextResponse.redirect(url)
          applySecurityHeaders(res)
          return res
        }
        const res = NextResponse.next({ request: { headers } })
        applySecurityHeaders(res)
        return res
      }

      const url = req.nextUrl.clone()
      if (role === 'agent') url.pathname = localize(locale, '/dashboard/agent')
      else if (role === 'customer') url.pathname = localize(locale, '/dashboard/customer')
      else url.pathname = localize(locale, '/dashboard')
      const res = NextResponse.redirect(url)
      applySecurityHeaders(res)
      return res
    } catch {
      const url = req.nextUrl.clone()
      url.pathname = localize(locale, '/login')
      const res = NextResponse.redirect(url)
      applySecurityHeaders(res)
      return res
    }
  }

  // next-intl copies request headers into its rewrite/next response overrides.
  // Never put the session token in an ordinary outgoing response header.
  headers.forEach((value, name) => req.headers.set(name, value))
  const intlResponse = intl(req)
  applySecurityHeaders(intlResponse)
  return intlResponse
}

export const config = {
  // Match everything except Next internals, static files, and media —
  // APIs are now included so the auth-header injection runs for them too.
  matcher: ['/((?!_next|_vercel|media|.*\\..*).*)'],
}
