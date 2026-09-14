import { test, expect, type Page } from '@playwright/test'
import { login, waitForHydration } from '../helpers/login'
import { testUser } from '../helpers/seedUser'

const SHOT_DIR = 'e2e-screenshots/dark-mode'

/**
 * Apply a theme the way the app does: persist the choice to `localStorage`, then
 * reload so ThemeInitScript picks it up.
 *
 * Driving the real mechanism beats injecting an init script: `addInitScript`
 * scripts accumulate on the page and race the app's own inline script under
 * load, which made the canvas assertion flaky.
 */
async function applyTheme(page: Page, theme: 'light' | 'dark'): Promise<void> {
  await page.evaluate((t) => localStorage.setItem('theme', t), theme)
  await page.reload({ waitUntil: 'domcontentloaded' })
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

/**
 * Assert the canvas is dark, but only once the app has actually applied the
 * theme. The app signals dark mode by setting `data-theme="dark"` on `<html>`
 * (see ThemeInitScript); waiting on that attribute keeps the canvas
 * measurement deterministic instead of sampling the DOM mid-navigation.
 */
async function expectDarkCanvas(page: Page, message: string): Promise<void> {
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark', { timeout: 15_000 })
  expect(await isDarkCanvas(page), message).toBe(true)
}

test.describe('Dark mode demo — bg-base-100 / canvas', () => {
  test('homepage applies dark background', async ({ page }) => {
    // First load establishes the origin so localStorage is writable.
    await page.goto('/')
    await expect(page.locator('h1').first()).toBeVisible()

    await applyTheme(page, 'light')
    await expect(page.locator('h1').first()).toBeVisible()
    await page.screenshot({ path: `${SHOT_DIR}/01-homepage-light.png`, fullPage: false })

    await applyTheme(page, 'dark')
    await expect(page.locator('h1').first()).toBeVisible()
    await expectDarkCanvas(page, 'homepage canvas should be dark')
    await page.screenshot({ path: `${SHOT_DIR}/02-homepage-dark.png`, fullPage: false })
  })

  test('property detail page applies dark background (previously relied on body)', async ({ page }) => {
    await page.goto('/properties')
    await applyTheme(page, 'dark')

    // Locale prefixing is `always`, so detail links are `/en/properties/<slug>`
    // — the old `a[href^="/properties/"]` never matched anything.
    const card = page.locator('a[href*="/properties/"]').first()

    // Data-dependent: a fresh database has no listings, and no amount of
    // clicking will produce one. Skip (rather than fail) so the suite stays
    // meaningful without a seeded catalogue.
    if ((await card.count()) === 0) {
      test.skip(true, 'No properties in the catalogue — run `npm run seed` first.')
    }

    await expect(card).toBeVisible()
    await card.click()
    await page.waitForURL(/\/properties\/.+/)
    await expect(page.locator('article').first()).toBeVisible()
    // The detail page's <article> has no bg-base-100 wrapper — it must inherit a
    // dark canvas from the fixed body background.
    await expectDarkCanvas(page, 'property detail canvas should be dark')
    await page.screenshot({ path: `${SHOT_DIR}/03-property-detail-dark.png`, fullPage: false })
  })

  test('authenticated dashboard applies dark background', async ({ page }) => {
    await page.goto('/login')
    await applyTheme(page, 'dark')

    await login({ page, user: testUser })

    // Land wherever the role routes us — that landing page *is* the dashboard,
    // so assert on it directly instead of bouncing to another role's route.
    await page.waitForURL(/\/(dashboard|admin)/)
    await waitForHydration(page, 'body')

    // Dashboard pages wrap content in <div className="space-y-8"> and rely on the
    // body canvas being dark.
    await expectDarkCanvas(page, 'dashboard canvas should be dark')
    await page.screenshot({ path: `${SHOT_DIR}/04-dashboard-dark.png`, fullPage: false })
  })
})
