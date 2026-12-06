/**
 * Screenshot pass for docs/platform-overview.html
 *
 * Captures the 8 images the document expects into docs/shots/.
 * Each file replaces its placeholder automatically (see the loader in the HTML).
 *
 * Credentials come from .env.shots (not covered by .gitignore — delete it after):
 *   SHOT_ADMIN_EMAIL / SHOT_ADMIN_PASSWORD   — super admin (also the demo customer)
 *   SHOT_AGENT_EMAIL / SHOT_AGENT_PASSWORD   — agent (optional; skipped if absent)
 *   SHOT_CUSTOMER_EMAIL / SHOT_CUSTOMER_PASSWORD — customer (optional; skipped)
 *   SHOT_BASE_URL                            — default http://localhost:4000
 *   SHOT_PROPERTY_SLUG                       — property page for the viewing panel
 *
 * Run:  ./node_modules/.bin/tsx scripts/capture-doc-screenshots.ts
 *
 * After running, downscale to 1440 px (the 2x captures are ~6 MB, 1440 is ~2.3 MB):
 * see the `sharp` one-liner in the README section of the doc.
 *
 * IMPORTANT: a super_admin CANNOT reach /dashboard/customer — that route
 * redirects to /login for any non-customer role, and the redirect lands on the
 * admin Control Center, so the shot looks plausible but is the wrong page.
 * Always open the PNG before believing the run succeeded.
 */
import { config as loadEnv } from 'dotenv'
loadEnv({ path: '.env.shots' })
loadEnv()
import { chromium, type Browser, type Page } from '@playwright/test'
import { mkdirSync, existsSync } from 'node:fs'
import path from 'node:path'

const BASE = process.env.SHOT_BASE_URL || 'http://localhost:4000'
const OUT = path.resolve(process.cwd(), 'docs/shots')
const PROPERTY_SLUG = process.env.SHOT_PROPERTY_SLUG || 'modern-2-bed-marina-view-apartment'

const ADMIN = {
  email: process.env.SHOT_ADMIN_EMAIL!,
  password: process.env.SHOT_ADMIN_PASSWORD!,
}
const AGENT = {
  email: process.env.SHOT_AGENT_EMAIL,
  password: process.env.SHOT_AGENT_PASSWORD,
}
const CUSTOMER = {
  email: process.env.SHOT_CUSTOMER_EMAIL,
  password: process.env.SHOT_CUSTOMER_PASSWORD,
}

const VIEWPORT = { width: 1440, height: 900 }

if (!ADMIN.email || !ADMIN.password) {
  console.error('Missing SHOT_ADMIN_EMAIL / SHOT_ADMIN_PASSWORD')
  process.exit(1)
}
mkdirSync(OUT, { recursive: true })

/** Sign in through the UI so the session cookie is set the way the app expects. */
async function login(page: Page, email: string, password: string, locale = 'en') {
  await page.goto(`${BASE}/${locale}/login`, { waitUntil: 'domcontentloaded' })
  // Wait for hydration before typing, otherwise the click can trigger a native
  // GET submit instead of the React handler.
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.fill('input[name="email"]', email)
  await page.fill('input[name="password"]', password)
  await Promise.all([
    page.waitForURL((u) => !u.pathname.endsWith('/login'), { timeout: 45_000 }).catch(() => {}),
    page.click('button[type="submit"]'),
  ])
  await page.waitForLoadState('networkidle').catch(() => {})
}

/** Give a page time to paint real data, not a skeleton. */
async function settle(page: Page, extra = 900) {
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForTimeout(extra)
}

/** Hide the cookie banner and the demo-corner so shots stay clean. */
async function declutter(page: Page) {
  await page
    .evaluate(() => {
      const kill = [
        '[class*="cookie" i]',
        '[id*="cookie" i]',
        '[class*="CookieConsent" i]',
        '[data-testid="cookie-banner"]',
      ]
      for (const sel of kill) {
        document.querySelectorAll(sel).forEach((el) => {
          const h = (el as HTMLElement)
          // Only remove small overlay-ish things, never page content.
          if (h.offsetHeight < 320) h.style.display = 'none'
        })
      }
    })
    .catch(() => {})
}

const shots: Array<{ id: string; note: string }> = []

async function shoot(page: Page, id: string, note: string, fullPage = false) {
  const file = path.join(OUT, `${id}.png`)
  await page.screenshot({ path: file, fullPage })
  shots.push({ id, note })
  console.log(`  saved ${id}.png  (${note})`)
}

async function main() {
  const browser: Browser = await chromium.launch()
  const ctx = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 2, // crisp on retina + when the PNG is scaled down
    locale: 'en-GB',
    timezoneId: 'Asia/Muscat',
  })
  const page = await ctx.newPage()

  // ---------------- public site (no auth) ----------------
  console.log('\n[public]')
  await page.goto(`${BASE}/en`, { waitUntil: 'domcontentloaded' })
  await settle(page)
  await declutter(page)
  await shoot(page, 'pub-01-home', 'home page, top including the search bar')

  // ---------------- sign in as the super admin (also the demo customer) ---
  console.log('\n[sign in]')
  await login(page, ADMIN.email, ADMIN.password)

  // ---------------- customer ----------------
  // The customer dashboard is role-gated: a super_admin is redirected away, so
  // this shot needs a real customer login. Skip rather than photograph the
  // wrong page.
  if (CUSTOMER.email && CUSTOMER.password) {
    console.log('\n[customer]')
    await ctx.clearCookies()
    await login(page, CUSTOMER.email, CUSTOMER.password)
    await page.goto(`${BASE}/en/dashboard/customer`, { waitUntil: 'domcontentloaded' })
    await settle(page)
    await declutter(page)
    // Guard: if we were bounced off the customer route, do not save a wrong image.
    if (page.url().includes('/dashboard/customer')) {
      await shoot(page, 'cust-01-dashboard', 'customer overview')
    } else {
      console.log(`  SKIPPED cust-01-dashboard — redirected to ${page.url()}`)
    }
  } else {
    console.log('\n[customer] SKIPPED dashboard — no SHOT_CUSTOMER_EMAIL / SHOT_CUSTOMER_PASSWORD')
  }

  // Booking panel: public page, but sign in so it reads "as a customer".
  if (ADMIN.email) {
    await ctx.clearCookies()
    await login(page, ADMIN.email, ADMIN.password)
  }
  await page.goto(`${BASE}/en/properties/${PROPERTY_SLUG}`, { waitUntil: 'domcontentloaded' })
  await settle(page)
  await declutter(page)
  // Scroll the booking panel into view WITHOUT clicking it — clicking runs
  // validation and leaves "Date is required" showing in the shot.
  await page
    .evaluate(() => {
      const date = document.querySelector('input[type="date"]')
      const panel =
        (date?.closest('form') as HTMLElement | null) ||
        (date?.closest('div.card, section, aside') as HTMLElement | null)
      if (!panel) return
      const top = panel.getBoundingClientRect().top + window.scrollY
      window.scrollTo({ top: Math.max(0, top - 120) }) // clear the sticky header
    })
    .catch(() => {})
  await page.waitForTimeout(800)
  await shoot(page, 'cust-02-viewing', 'booking panel: date, time, notes + grouped amenities')

  // ---------------- admin ----------------
  // Requires an admin/super_admin session; reset to one before the admin shots.
  console.log('\n[admin]')
  await ctx.clearCookies()
  await login(page, ADMIN.email, ADMIN.password)

  // Property editing form — the Payload admin, English + Arabic side by side.
  // The id is a known published listing; change SHOT_PROPERTY_ID if it 404s.
  await page.goto(`${BASE}/admin/collections/properties/${process.env.SHOT_PROPERTY_ID || '25'}`, {
    waitUntil: 'domcontentloaded',
  })
  await settle(page, 2500)
  await declutter(page)
  if (page.url().includes('/admin/collections/properties/')) {
    await shoot(page, 'admin-01-property', 'property edit form')
  } else {
    console.log(`  SKIPPED admin-01-property — landed on ${page.url()}`)
  }

  await page.goto(`${BASE}/en/dashboard/admin/reviews`, { waitUntil: 'domcontentloaded' })
  await settle(page)
  await declutter(page)
  if (page.url().includes('/dashboard/admin/reviews')) {
    await shoot(page, 'admin-02-reviews', 'review moderation queue')
  } else {
    console.log(`  SKIPPED admin-02-reviews — landed on ${page.url()}`)
  }

  await page.goto(`${BASE}/en/dashboard/admin/notification-templates`, {
    waitUntil: 'domcontentloaded',
  })
  await settle(page)
  await declutter(page)
  if (page.url().includes('/notification-templates')) {
    await shoot(page, 'admin-03-templates', 'all 7 message templates')
  } else {
    console.log(`  SKIPPED admin-03-templates — landed on ${page.url()}`)
  }

  // ---------------- agent ----------------
  if (AGENT.email && AGENT.password) {
    console.log('\n[agent]')
    await ctx.clearCookies()
    await login(page, AGENT.email, AGENT.password)

    await page.goto(`${BASE}/en/dashboard/agent`, { waitUntil: 'domcontentloaded' })
    await settle(page)
    await declutter(page)
    if (page.url().includes('/dashboard/agent')) {
      await shoot(page, 'agent-01-dashboard', 'agent daily work queue')
    } else {
      console.log(`  SKIPPED agent-01-dashboard — landed on ${page.url()}`)
    }

    const leadId = await page.evaluate(async () => {
      const res = await fetch('/api/agent/leads?limit=1', { headers: { accept: 'application/json' } })
      if (!res.ok) return null
      const json = await res.json()
      const id = json?.docs?.[0]?.id ?? json?.[0]?.id
      return id ? String(id) : null
    })
    const target = leadId ? `/en/dashboard/agent/leads/${leadId}` : '/en/dashboard/agent/leads'
    await page.goto(`${BASE}${target}`, { waitUntil: 'domcontentloaded' })
    await settle(page, 1400)
    await declutter(page)
    await shoot(page, 'agent-02-lead', 'lead detail with activity timeline')
  } else {
    console.log('\n[agent] SKIPPED — no SHOT_AGENT_EMAIL / SHOT_AGENT_PASSWORD')
  }

  await browser.close()

  console.log('\n=== summary ===')
  for (const s of shots) console.log(`  ${s.id}.png — ${s.note}`)
  const missing = [
    'pub-01-home',
    'cust-01-dashboard',
    'cust-02-viewing',
    'agent-01-dashboard',
    'agent-02-lead',
    'admin-01-property',
    'admin-02-reviews',
    'admin-03-templates',
  ].filter((id) => !existsSync(path.join(OUT, `${id}.png`)))
  console.log(missing.length ? `MISSING: ${missing.join(', ')}` : 'All 8 captured.')
}

main().catch((err) => {
  console.error('CAPTURE FAILED:', err)
  process.exit(1)
})
