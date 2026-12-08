import { authHeaders } from './lib/authHeaders'
import { NextResponse, type NextRequest } from 'next/server'
import createIntlMiddleware from 'next-intl/middleware'
import { routing, type AppLocale } from './i18n/routing'
import { hitRateLimit } from './lib/rateLimit'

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

/* ---------- Rate limiting ---------- */
// Fixed-window limiter; counters live in Redis when REDIS_URL is set (shared
// across instances) and in a per-process Map otherwise. See src/lib/rateLimit.ts.
const RATE_LIMIT = 60 // requests per window

const PUBLIC_API_PREFIXES = [
  '/api/ai',
  '/api/enquiries',
  '/api/viewings',
  '/api/reviews',
  '/api/contact',
  '/api/auth',
  '/api/agent',
]

// Credential endpoints get a tighter bucket on top of the global window:
// brute-forcing login or bombing forgot-password emails must burn far fewer
// than 60 attempts/minute. Keyed separately (`auth:<ip>`) so a burst of public
// browsing does not lock someone out of logging in.
const AUTH_RATE_LIMIT = 10
const AUTH_RATE_LIMITED_PATHS = [
  '/api/users/login',
  '/api/users/forgot-password',
  '/api/users/reset-password',
  '/api/register',
  '/api/agent-applications/register',
]

function clientIp(req: NextRequest): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
}

function rateLimit(ip: string): Promise<{ ok: boolean; retryAfter: number }> {
  return hitRateLimit(ip, RATE_LIMIT)
}

function tooManyRequests(retryAfter: number): NextResponse {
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

/* ---------- Content-Security-Policy ---------- */
// CSP_MODE controls rollout: `off` (default in dev), `report` (default in
// production — violations are logged by the browser but nothing is blocked),
// `enforce`. `CSP_REPORT_URI` optionally forwards violation reports.
//
// Allowlist reflects what the app actually loads:
//  - script: Next's own scripts, nonce + strict-dynamic in enforce mode
//    (React/Next inject further scripts dynamically, which strict-dynamic
//    permits once the initial nonced script runs).
//  - style: 'unsafe-inline' — Next injects inline styles; Leaflet/MapLibre
//    inject style attributes at runtime.
//  - img: https: — media may live on an admin-configured S3/CDN host.
//  - connect: https:/wss: — MapLibre style URLs and tile servers are
//    admin-configured (any host), Google Maps SDK fetches googleapis.com.
//  - frame: `'self'` PLUS the third-party embeds. Floor-plan PDFs are rendered
//    as `<iframe src={file.url}>` (components/property/FloorPlanList.tsx) and a
//    media file is same-origin (`/api/media/file/…`) when local storage is in
//    use — so omitting `'self'` from frame-src reports/blocks every PDF floor
//    plan. Video walkthroughs (src/lib/embed.ts) and the Google Maps embed API
//    need their own hosts. `https:` mirrors img-src: media may live on an
//    admin-configured S3/CDN host, which is also framed by those iframes.
const FRAME_SRC = "'self' https: https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com https://www.google.com"
//  - worker: blob: — MapLibre spawns a blob worker.

function buildCsp(nonce: string, mode: 'off' | 'report' | 'enforce'): string {
  const isProd = process.env.NODE_ENV === 'production'
  const scriptSrc = isProd
    ? `'self' 'nonce-${nonce}' 'strict-dynamic'`
    : `'self' 'unsafe-inline' 'unsafe-eval'`
  const parts = [
    `default-src 'self'`,
    `script-src ${scriptSrc}`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: blob: https:`,
    `font-src 'self' data:`,
    `connect-src 'self' https: wss:`,
    `frame-src ${FRAME_SRC}`,
    `worker-src 'self' blob:`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'self'`,
  ]
  // `upgrade-insecure-requests` is meaningless (and triggers a browser warning)
  // inside a report-only policy, so only emit it when CSP is actually enforced.
  if (mode === 'enforce') parts.push('upgrade-insecure-requests')
  return parts.join('; ')
}

function cspMode(): 'off' | 'report' | 'enforce' {
  const mode = (process.env.CSP_MODE || '').toLowerCase()
  if (mode === 'enforce' || mode === 'report' || mode === 'off') return mode
  return process.env.NODE_ENV === 'production' ? 'report' : 'off'
}

/** Fresh nonce + policy for one request, or null when CSP is off. */
function newCsp(): { nonce: string; policy: string; header: string } | null {
  const mode = cspMode()
  if (mode === 'off') return null
  const nonce = crypto.randomUUID()
  return {
    nonce,
    policy: buildCsp(nonce, mode),
    header:
      mode === 'enforce'
        ? 'Content-Security-Policy'
        : 'Content-Security-Policy-Report-Only',
  }
}

/** Set the policy on the RESPONSE. In enforce mode also set it (and the nonce)
 *  on the REQUEST headers first — Next reads the request-header policy to
 *  extract the nonce and apply it to its own scripts (documented pattern). */
function primeRequest(csp: NonNullable<ReturnType<typeof newCsp>>, headers: Headers) {
  headers.set('x-nonce', csp.nonce)
  if (csp.header === 'Content-Security-Policy') headers.set(csp.header, csp.policy)
}

/**
 * Forward the resolved pathname to the server component tree as `x-pathname`.
 *
 * Server components cannot read the URL (Next dropped `x-invoke-path`), so a
 * layout that must branch on the route — e.g. suppressing the global AI chat
 * widget on a listing detail page — has no other way to see it. Do NOT
 * conflict with Auth.js: it reads `x-split-url` if present.
 */
function stampPathname(headers: Headers, pathname: string) {
  headers.set('x-pathname', pathname)
}

function respondWithCsp(res: NextResponse, csp: NonNullable<ReturnType<typeof newCsp>>) {
  res.headers.set(csp.header, csp.policy)
  if (process.env.CSP_REPORT_URI) res.headers.append(csp.header, `report-uri ${process.env.CSP_REPORT_URI}`)
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl

  if (isStaticAsset(pathname)) return NextResponse.next()

  const token = req.cookies.get('payload-token')?.value
  const locale = detectLocale(pathname)

  const headers = authHeaders(req.headers)
  stampPathname(headers, pathname)

  if (pathname.startsWith('/api')) {
    const ip = clientIp(req)
    // Credential endpoints: strict per-IP bucket first.
    if (AUTH_RATE_LIMITED_PATHS.some((p) => pathname === p)) {
      const { ok, retryAfter } = await hitRateLimit(`auth:${ip}`, AUTH_RATE_LIMIT)
      if (!ok) return tooManyRequests(retryAfter)
    }
    // Rate-limit public API surface only.
    if (PUBLIC_API_PREFIXES.some((p) => pathname.startsWith(p))) {
      const { ok, retryAfter } = await rateLimit(ip)
      if (!ok) return tooManyRequests(retryAfter)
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
      const [{ getPayload }, { default: payloadConfig }, { authenticateFirstFactor }, { isMfaVerified }] =
        await Promise.all([
          import('payload'),
          import('@/payload.config'),
          import('./lib/auth'),
          import('./lib/mfaSession'),
        ])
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
        const csp = newCsp()
        if (csp) primeRequest(csp, headers)
        const res = NextResponse.next({ request: { headers } })
        if (csp) respondWithCsp(res, csp)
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
  const csp = newCsp()
  if (csp) primeRequest(csp, req.headers)
  const intlResponse = intl(req)
  if (csp) respondWithCsp(intlResponse, csp)
  applySecurityHeaders(intlResponse)
  return intlResponse
}

export const config = {
  // Match everything except Next internals, static files, and media —
  // APIs are now included so the auth-header injection runs for them too.
  matcher: ['/((?!_next|_vercel|media|.*\\..*).*)'],
}
