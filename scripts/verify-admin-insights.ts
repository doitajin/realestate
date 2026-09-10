import 'dotenv/config'

import { createHmac } from 'node:crypto'

import { getPayload } from 'payload'

import configPromise from '../src/payload.config'

/**
 * Dev-only smoke test for the Payload admin charts.
 *
 * Mints a `payload-token` JWT from a real session (Payload has
 * `auth.useSessions` enabled, so a token without a valid `sid` claim resolves
 * to no user) and then fetches:
 *   - /admin/insights            -> the custom Insights dashboard view
 *   - /admin/collections/<slug>  -> the list views carrying the status chart
 *
 * IMPORTANT: every chart component is a client component that renders nothing
 * until it has fetched its data post-hydration, so grepping the SSR HTML for
 * chart markup is a guaranteed false negative. Each page is therefore loaded in
 * a real browser and the *hydrated* DOM is inspected. The plain fetch is kept
 * only to assert the HTTP status.
 *
 * Run with the dev server up:
 *   NODE_ENV=development npx tsx scripts/verify-admin-insights.ts
 */

const BASE = `http://localhost:${process.env.PORT || 3000}`
const NO_BROWSER = process.argv.includes('--no-browser')

const b64url = (input: Buffer | string) => Buffer.from(input).toString('base64url')

function signJwt(payload: Record<string, unknown>, secret: string) {
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const body = b64url(JSON.stringify(payload))
  const sig = createHmac('sha256', secret).update(`${header}.${body}`).digest()
  return `${header}.${body}.${b64url(sig)}`
}

const payload = await getPayload({ config: await configPromise })

const { docs } = await payload.find({
  collection: 'users',
  where: { role: { in: ['admin', 'super_admin'] } },
  limit: 5,
  depth: 0,
  overrideAccess: true,
  showHiddenFields: true,
})

const admin = docs.find((doc: any) => Array.isArray(doc.sessions) && doc.sessions.length) as any
if (!admin) {
  console.error('No admin with sessions found.')
  process.exit(1)
}

const session = admin.sessions.find((s: any) => Date.parse(s.expiresAt) > Date.now()) ?? admin.sessions[0]

const token = signJwt(
  {
    id: admin.id,
    email: admin.email,
    collection: 'users',
    sid: session.id,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 3600,
  },
  payload.secret,
)

console.log(`Admin #${admin.id} <${admin.email}> session ${session.id} (expires ${session.expiresAt})`)

type Browser = Awaited<ReturnType<typeof import('playwright')['chromium']['launch']>>
let browser: Browser | null = null

async function ensureBrowser() {
  if (NO_BROWSER || browser) return browser
  const { chromium } = await import('playwright')
  browser = await chromium.launch()
  return browser
}

/** Loads the page in Chromium and greps the *hydrated* DOM. */
async function renderedHtml(path: string) {
  const b = await ensureBrowser()
  if (!b) return null
  const context = await b.newContext({ viewport: { width: 1440, height: 1000 } })
  // Webfont requests stall page.screenshot()/idle detection; charts don't need them.
  await context.route(/\.(woff2?|ttf|otf|eot)(\?.*)?$/, (route) => route.abort())
  await context.addCookies([
    { name: 'payload-token', value: token, domain: 'localhost', path: '/' },
  ])
  const page = await context.newPage()
  try {
    await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded', timeout: 60_000 })
    await page.waitForSelector('.recharts-wrapper', { timeout: 60_000 }).catch(() => {})
    await page.waitForTimeout(2500) // let async count requests settle
    return await page.content()
  } finally {
    await context.close()
  }
}

async function check(label: string, path: string, needles: string[]) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { Cookie: `payload-token=${token}`, Authorization: `JWT ${token}` },
    redirect: 'manual',
  })
  const html = await res.text()
  if (process.env.DUMP) {
    const { writeFileSync } = await import('node:fs')
    writeFileSync(`scripts/_dump${path.replace(/\W+/g, '_')}.html`, html)
  }

  const dom = (await renderedHtml(path)) ?? html
  const source = dom === html ? 'ssr' : 'hydrated dom'
  const missing = needles.filter((n) => !dom.includes(n))

  console.log(
    `\n[${label}] ${path} -> ${res.status}${res.headers.get('location') ? ` (redirect ${res.headers.get('location')})` : ''} · ${html.length} bytes · checked ${source}`,
  )
  console.log(`  found:   ${needles.filter((n) => dom.includes(n)).join(', ') || '—'}`)
  if (missing.length) console.log(`  MISSING: ${missing.join(', ')}`)
  return missing.length === 0 && res.status < 400
}

const results = [
  await check('insights view', '/admin/insights', [
    'Insights',
    'Properties by status',
    'Lead pipeline',
    'Created per month',
    'Top locations',
    'Leads per agent',
    'recharts-wrapper',
  ]),
  await check('properties list', '/admin/collections/properties', [
    'Status distribution',
    'recharts-wrapper',
  ]),
  await check('users list', '/admin/collections/users', [
    'Role distribution',
    'recharts-wrapper',
  ]),
  await check('viewing requests list', '/admin/collections/viewing-requests', [
    'Status distribution',
  ]),
]

if (browser) await browser.close()

const failed = results.filter((r) => !r).length
console.log(`\n${failed ? `FAIL (${failed}/${results.length})` : `OK — all ${results.length} checks passed`}`)
process.exit(failed ? 1 : 0)
