import { test, expect, type Page } from '@playwright/test'
import { login } from '../helpers/login'
import { testUser } from '../helpers/seedUser'

const SERVER = process.env.SERVER_URL || 'http://localhost:3000'
const SHOT_DIR = 'e2e-screenshots/dark-mode'

/** Force a theme before any app script runs (mirrors ThemeInitScript). */
function forceTheme(page: Page, theme: 'light' | 'dark') {
  return page.addInitScript((t) => {
    try {
      localStorage.setItem('theme', t)
    } catch {}
  }, theme)
}

/** Returns true when the page canvas (body background) is visually dark. */
async function isDarkCanvas(page: Page): Promise<boolean> {
  const bg = await page.evaluate(() => {
    const c = getComputedStyle(document.body).backgroundColor
    const m = c.match(/\d+/g)
    if (!m) return 255
    const [r, g, b] = m.map(Number)
    return (r + g + b) / 3
  })
  return bg < 80
}

test.describe('Dark mode demo — bg-base-100 / canvas', () => {
  test('homepage applies dark background', async ({ page }) => {
    forceTheme(page, 'light')
    await page.goto(SERVER)
    await expect(page.locator('h1').first()).toBeVisible()
    await page.screenshot({ path: `${SHOT_DIR}/01-homepage-light.png`, fullPage: false })

    forceTheme(page, 'dark')
    await page.goto(SERVER)
    await expect(page.locator('h1').first()).toBeVisible()
    expect(await isDarkCanvas(page), 'homepage canvas should be dark').toBe(true)
    await page.screenshot({ path: `${SHOT_DIR}/02-homepage-dark.png`, fullPage: false })
  })

  test('property detail page applies dark background (previously relied on body)', async ({ page }) => {
    forceTheme(page, 'dark')
    await page.goto(`${SERVER}/properties`)
    // Open the first property detail page.
    const card = page.locator('a[href^="/properties/"]').first()
    await expect(card).toBeVisible()
    await card.click()
    await page.waitForURL(/\/properties\/.+/)
    await expect(page.locator('article').first()).toBeVisible()
    // The detail page's <article> has no bg-base-100 wrapper — it must inherit a
    // dark canvas from the fixed body background.
    expect(await isDarkCanvas(page), 'property detail canvas should be dark').toBe(true)
    await page.screenshot({ path: `${SHOT_DIR}/03-property-detail-dark.png`, fullPage: false })
  })

  test('authenticated dashboard applies dark background', async ({ page }) => {
    forceTheme(page, 'dark')
    await login({ page, serverURL: SERVER, user: testUser })

    // Land wherever the role routes us, then stay in the dark dashboard area.
    await page.waitForURL(/\/(dashboard|admin)/)
    const url = page.url()
    const target = url.includes('/admin') ? `${SERVER}/dashboard/customer` : url
    await page.goto(target, { waitUntil: 'domcontentloaded' })

    // Dashboard pages wrap content in <div className="space-y-8"> and rely on the
    // body canvas being dark.
    expect(await isDarkCanvas(page), 'dashboard canvas should be dark').toBe(true)
    await page.screenshot({ path: `${SHOT_DIR}/04-dashboard-dark.png`, fullPage: false })
  })
})
