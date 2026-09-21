import { test, expect } from '@playwright/test'
import { TEST_USER } from './helpers/test-user'

/**
 * Booking a viewing (the "booking" surface from the gaps doc).
 *
 * The property detail page renders `PropertyActionTabs` with the "viewing" tab
 * active by default, which shows `ViewingRequestForm` (date + time + notes).
 * Submitting posts to `/api/viewings` and, on success, replaces the form with a
 * success alert (`alert-success`). The API rejects past dates and requires a
 * future one, so we book 7 days out.
 *
 * See `src/components/ViewingRequestForm.tsx` and `src/app/api/viewings/route.ts`.
 */
test.describe('Booking a viewing', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/en/login')
    await page.fill('input[name="email"]', TEST_USER.email)
    await page.fill('input[name="password"]', TEST_USER.password)
    await page.click('button[type="submit"]')
    await page.waitForURL('**/dashboard**')
  })

  test('requests a property viewing and shows confirmation', async ({ page }) => {
    const res = await page.request.get('/api/properties?limit=1&depth=0')
    expect(res.ok()).toBeTruthy()
    const body = (await res.json()) as { docs?: Array<{ slug?: string }> }
    const slug = body.docs?.[0]?.slug
    expect(slug, 'a property with a slug must exist to book a viewing').toBeTruthy()

    await page.goto(`/en/properties/${slug}`)

    const dateInput = page.locator('input[type="date"]').first()
    await expect(dateInput).toBeVisible()

    const future = new Date()
    future.setDate(future.getDate() + 7)
    await dateInput.fill(future.toISOString().split('T')[0])
    await page.locator('input[type="time"]').first().fill('10:00')

    await page.locator('form:has(input[type="date"]) button[type="submit"]').click()

    await expect(page.locator('.alert-success')).toBeVisible()
  })
})
