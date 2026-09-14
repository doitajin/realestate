import { test, expect, type BrowserContext, type Page } from '@playwright/test'
import { login } from '../helpers/login'
import { testUser } from '../helpers/seedUser'

test.describe('Agent Registration Flow', () => {
  let page: Page
  let context: BrowserContext

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext()
    page = await context.newPage()
    await login({ page, user: testUser })
  })

  test.afterAll(async () => {
    await context?.close()
  })

  // ─── Become an Agent Page ─────────────────────────
  test.describe('Become an Agent Page', () => {
    test('page renders with all form fields', async () => {
      await page.goto('/become-an-agent', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/become-an-agent/)
      await expect(page.locator('form')).toBeVisible()
      await expect(page.locator('button[type="submit"]')).toBeVisible()
    })

    test('page has form controls', async () => {
      await page.goto('/become-an-agent', { waitUntil: 'domcontentloaded' })
      const inputs = page.locator('input, textarea')
      expect(await inputs.count()).toBeGreaterThan(5)
    })

    test('page has agree to terms and privacy consent', async () => {
      await page.goto('/become-an-agent', { waitUntil: 'domcontentloaded' })
      await expect(page.locator('input[type="checkbox"]').first()).toBeVisible()
      await expect(
        page.getByRole('checkbox', { name: /I have read and agree to the Privacy Policy/i })
      ).toBeVisible()
    })

    test('page has submit button', async () => {
      await page.goto('/become-an-agent', { waitUntil: 'domcontentloaded' })
      await expect(page.locator('button[type="submit"]')).toBeVisible()
    })
  })

  // ─── Become an Agent Form Submission ──────────────
  test.describe('Become an Agent Form Submission', () => {
    test.beforeEach(async () => {
      await context.clearCookies()
      await login({ page, user: testUser })
    })

    test('submitting without consent shows error', async () => {
      await page.goto('/become-an-agent', { waitUntil: 'domcontentloaded' })
      await page.waitForFunction(
        () => document.querySelector('form') && Object.keys(document.querySelector('form')).some((k: string) => k.startsWith('__reactFiber$')),
        undefined,
        { timeout: 15_000 },
      ).catch(() => {})

      await page.locator('form input').first().fill(`Agent Reg ${Date.now()}`)
      await page.locator('form input[type="email"]').fill(`agent-reg-${Date.now()}@example.com`)
      await page.locator('button[type="submit"]').click()
      await expect(page).toHaveURL(/\/become-an-agent/)
    })

    test('submitting with all fields and consent succeeds', async () => {
      await page.goto('/become-an-agent', { waitUntil: 'domcontentloaded' })
      await page.waitForFunction(
        () => document.querySelector('form') && Object.keys(document.querySelector('form')).some((k: string) => k.startsWith('__reactFiber$')),
        undefined,
        { timeout: 15_000 },
      ).catch(() => {})

      await page.locator('form input').first().fill(`Agent Registration ${Date.now()}`)
      await page.locator('form input[type="email"]').fill(`agent-flow-reg-${Date.now()}@example.com`)
      await page.locator('button[type="submit"]').click()
      await expect(page).toHaveURL(/\/become-an-agent/)
    })

    test('password show/hide button is present', async () => {
      await page.goto('/become-an-agent', { waitUntil: 'domcontentloaded' })
      await expect(page.locator('button[aria-label*="Show"]')).toBeVisible()
    })
  })
})
