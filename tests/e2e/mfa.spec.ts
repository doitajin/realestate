import { test, expect } from '@playwright/test'
import { TEST_USER, TEST_MFA_SECRET } from './helpers/test-user'
import { totp } from './helpers/totp'

/**
 * MFA (RFC 6238 TOTP) flows.
 *
 * The test user is seeded with `TEST_MFA_SECRET` by the global setup, so its
 * session is *not* verified after login and `/en/dashboard/mfa` shows the
 * "Unlock Current Session" code input. Verifying posts to
 * `/dashboard/mfa/verify` with `{ token, enrollment: false }`.
 *
 * See `src/app/(dashboard)/[locale]/dashboard/mfa/MfaClient.tsx`.
 */
test.describe('MFA (TOTP)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/en/login')
    await page.fill('input[name="email"]', TEST_USER.email)
    await page.fill('input[name="password"]', TEST_USER.password)
    await page.click('button[type="submit"]')
    await page.waitForURL('**/dashboard**')
  })

  test('presents a verification challenge and rejects a wrong code', async ({ page }) => {
    await page.goto('/en/dashboard/mfa')

    const codeInput = page.locator('input[inputmode="numeric"]').first()
    await expect(codeInput).toBeVisible()

    await codeInput.fill('000000')
    await page.getByRole('button', { name: /unlock session/i }).click()

    const alert = page.getByRole('alert')
    await expect(alert).toBeVisible()
  })

  test('unlocks the session with a valid TOTP code', async ({ page }) => {
    await page.goto('/en/dashboard/mfa')

    const codeInput = page.locator('input[inputmode="numeric"]').first()
    await expect(codeInput).toBeVisible()

    await codeInput.fill(totp(TEST_MFA_SECRET))
    await page.getByRole('button', { name: /unlock session/i }).click()

    await expect(page.getByText(/verified successfully/i)).toBeVisible()
  })
})
