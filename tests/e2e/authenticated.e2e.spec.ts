import { test, expect } from '@playwright/test'

/**
 * Authenticated User flows
 *
 * These tests share a single browser context seeded with the test user
 * (created in global-setup.ts) so we authenticate once in beforeAll.
 *
 * Covers:
 *  - Login with valid test credentials
 *  - Redirect to dashboard after login
 *  - Favorites page is accessible when authenticated
 *  - Dashboard renders authenticated content
 *  - Unauthenticated access to /favorites redirects to /login
 */
import { login } from '../helpers/login'
import { testUser } from '../helpers/seedUser'
import type { BrowserContext, Page } from '@playwright/test'

test.describe('Authenticated User Flows', () => {
  let context: BrowserContext
  let page: Page

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext()
    page = await context.newPage()
    await login({ page, user: testUser })
  })

  test.afterAll(async () => {
    await context?.close()
  })

  test('login with valid credentials redirects to dashboard or admin', async () => {
    await expect(page).toHaveURL(/\/(dashboard|admin)/)
  })

  test('authenticated session cookie persists on reload', async () => {
    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(page).toHaveURL(/\/(dashboard|admin)/)
  })

  test('favorites page is accessible when authenticated', async () => {
    await page.goto('/favorites', { waitUntil: 'domcontentloaded' })
    // Should NOT redirect to login
    await expect(page).not.toHaveURL(/\/login/)
    await expect(page.getByRole('heading').first()).toBeVisible()
  })

  test('favorites shows empty-state or property grid', async () => {
    await page.goto('/favorites', { waitUntil: 'domcontentloaded' })
    // Either the grid or the empty state is visible, never a blank screen
    const hasGrid = await page.locator('[data-testid="property-grid"]').count()
    const hasEmpty = await page.getByRole('heading', { name: /Saved Favorites|No saved/i }).count()
    expect(hasGrid + hasEmpty).toBeGreaterThan(0)
  })
})

test.describe('Unauthenticated Access Guards', () => {
  test('/favorites redirects to /login when not authenticated', async ({ page }) => {
    await page.goto('/favorites')
    await expect(page).toHaveURL(/\/login/)
  })
})
