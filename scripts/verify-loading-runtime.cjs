/**
 * Runtime proof that a `loading.tsx` Suspense fallback (the skeleton) actually
 * renders during a client-side navigation in Next.js App Router.
 *
 * Strategy:
 *  - Serve is already running on :3100 (dev).
 *  - Block Next.js <Link> PREFETCH for /en/agents so the RSC payload is never
 *    cached (prefetch would make navigation instant and hide the skeleton).
 *  - Delay the REAL navigation RSC request by 2s to widen the suspend window
 *    during which the destination segment's `loading.tsx` is shown.
 *  - Poll the DOM during the transition for `[role="status"]` and `.skeleton`
 *    bars, screenshot the first frame that shows them, and assert presence.
 *
 * Exit codes: 0 = skeleton observed; 1 = not observed; 2 = script error.
 */
const { chromium } = require('playwright')

const BASE = process.env.BASE_URL || 'http://localhost:3100'
const TARGET = process.env.TARGET || '/en/agents'
const SHOT = process.env.SHOT || './loading-runtime-proof.png'
const SUSPEND_MS = 2000

;(async () => {
  const browser = await chromium.launch({
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  })
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })

  // Block prefetch, widen the real navigation window.
  await page.route('**' + TARGET + '**', async (route) => {
    const h = route.request().headers()
    const isPrefetch =
      h['next-router-prefetch'] === '1' || h['Next-Router-Prefetch'] === '1'
    if (isPrefetch) return route.abort()
    await new Promise((r) => setTimeout(r, SUSPEND_MS))
    await route.continue()
  })

  let maxSkeletons = 0
  let sawStatus = false
  let statusLabel = null
  let screenshotPath = null

  async function poll() {
    const state = await page.evaluate(() => {
      const status = document.querySelector('[role="status"]')
      const skels = document.querySelectorAll('.skeleton').length
      const label = status
        ? (status.getAttribute('aria-label') ||
           status.textContent ||
           status.getAttribute('aria-labelledby') ||
           null)
        : null
      return {
        status: !!status,
        label,
        skels,
        url: location.pathname,
      }
    })
    if (state.skels > maxSkeletons) maxSkeletons = state.skels
    if (state.status && !sawStatus) {
      sawStatus = true
      statusLabel = state.label
      screenshotPath = SHOT
      await page.screenshot({ path: screenshotPath })
    }
    return state
  }

  // Land on the home page first (real SSR/full load).
  // NOTE: not 'networkidle' — the dev server keeps an HMR websocket open,
  // which would make networkidle never resolve.
  await page.goto(BASE + '/en', { waitUntil: 'domcontentloaded' })
  await page.waitForLoadState('load').catch(() => {})
  await page.locator('a[href="' + TARGET + '"]').first().waitFor({ state: 'visible', timeout: 15000 })

  // Find the client-side link to the target and click it (Next <Link>).
  const link = page.locator('a[href="' + TARGET + '"]').first()
  const linkCount = await page.locator('a[href="' + TARGET + '"]').count()
  if (linkCount === 0) {
    // Fallback: any agent-related link; if none, report.
    console.error('NO_LINK: could not find a[href="' + TARGET + '"] on /en')
    await browser.close()
    process.exit(1)
  }

  // Start polling concurrently with the click.
  const pollP = (async () => {
    for (let i = 0; i < 120; i++) {
      await poll()
      await page.waitForTimeout(40)
    }
  })()

  await link.click()

  // Wait until the navigation settles (skeleton gone, real content present).
  await page
    .waitForFunction(
      () => {
        const main = document.querySelector('main')
        const status = document.querySelector('[role="status"]')
        return main && !status && document.querySelectorAll('.skeleton').length === 0
      },
      { timeout: 15000 }
    )
    .catch(() => {})

  await pollP
  await browser.close()

  const result = { sawStatus, maxSkeletons, statusLabel, screenshotPath, target: TARGET }
  console.log('RESULT ' + JSON.stringify(result))
  process.exit(sawStatus && maxSkeletons > 0 ? 0 : 1)
})().catch((e) => {
  console.error('SCRIPT_ERROR', e && e.stack ? e.stack : e)
  process.exit(2)
})
