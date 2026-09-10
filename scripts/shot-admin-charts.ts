import 'dotenv/config'

import { createHmac } from 'node:crypto'
import { mkdirSync } from 'node:fs'

import { chromium } from 'playwright'
import { getPayload } from 'payload'

import configPromise from '../src/payload.config'

/**
 * Dev-only: screenshots the new admin charts so they can be eyeballed without
 * clicking through the CMS. Mints a session token (Payload has
 * `auth.useSessions`), sets it as the `payload-token` cookie, then captures:
 *   - /admin/insights
 *   - /admin/collections/properties (list-view distribution chart)
 *
 * Usage: NODE_ENV=development npx tsx scripts/shot-admin-charts.ts
 */

const BASE = `http://localhost:${process.env.PORT || 3000}`
const OUT = 'scripts/_shots'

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
const session =
  admin.sessions.find((s: any) => Date.parse(s.expiresAt) > Date.now()) ?? admin.sessions[0]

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

mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1440, height: 1200 } })
await context.addCookies([{ name: 'payload-token', value: token, url: BASE }])
const page = await context.newPage()

// Web fonts are fetched from a CDN; offline they never resolve and
// `page.screenshot()` blocks on `document.fonts.ready` forever.
await context.route(/\.(woff2?|ttf|otf|eot)(\?.*)?$/, (route) => route.abort())

async function shoot(name: string, path: string, waitFor: string) {
  await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded', timeout: 120000 })
  try {
    await page.waitForSelector(waitFor, { timeout: 60000 })
  } catch {
    console.log(`  (${name}) timed out waiting for ${waitFor}`)
  }
  // Give the client-side count requests a moment to settle.
  await page.waitForTimeout(3000)
  const file = `${OUT}/${name}.png`
  await page.screenshot({ path: file, fullPage: true })
  const surfaces = await page.locator('.recharts-surface').count()
  console.log(`  ${name}: ${file} · ${surfaces} chart surface(s)`)
}

await shoot('insights', '/admin/insights', '.recharts-surface')
await shoot('properties-list', '/admin/collections/properties', '.recharts-surface')

await browser.close()
process.exit(0)
