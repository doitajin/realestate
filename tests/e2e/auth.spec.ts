import { test, expect } from '@playwright/test'
import { TEST_USER } from './helpers/test-user'

/**
 * Auth flows (frontend login).
 *
 * The login form posts to `/api/users/login` and, on success, hard-navigates to
 * `/en/dashboard` (see `src/app/(frontend)/[locale]/(auth)/login/page.tsx`).
 * Unauthenticated visits to any `(dashboard)` route are server-redirected to
 * `/en/login` by `src/app/(dashboard)/[locale]/layout.tsx`.
 */
test.describe('Authentication', () => {
  test('logs in with valid credentials and reaches the dashboard', async ({ page }) => {
    await page.goto('/en/login')
    await page.fill('input[name="email"]', TEST_USER.email)
    await page.fill('input[name="password"]', TEST_USER.password)
    await page.click('button[type="submit"]')

    await page.waitForURL('**/dashboard**')
    expect(page.url()).toContain('/dashboard')
  })

  test('rejects invalid credentials with a visible error', async ({ page }) => {
    await page.goto('/en/login')
    await page.fill('input[name="email"]', TEST_USER.email)
    await page.fill('input[name="password"]', 'definitely-not-the-password')
    await page.click('button[type="submit"]')

    const alert = page.getByRole('alert')
    await expect(alert).toBeVisible()
  })

  test('redirects unauthenticated users away from the dashboard', async ({ page }) => {
    await page.goto('/en/dashboard')

    await page.waitForURL('**/login**')
    expect(page.url()).toContain('/login')
  })
})
