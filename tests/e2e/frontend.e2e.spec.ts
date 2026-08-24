import { test, expect } from '@playwright/test'

test.describe('Frontend', () => {
  test('homepage renders hero and search', async ({ page }) => {
    await page.goto('http://localhost:3000')
    await expect(page).toHaveTitle(/RealEstate\.om/)
    await expect(page.locator('h1').first()).toContainText(/Find Your Sanctuary in the Sultanate/)
    await expect(page.locator('.search-bar')).toBeVisible()
  })

  test('can navigate to property listing', async ({ page }) => {
    await page.goto('http://localhost:3000/properties')
    await expect(page.locator('h1')).toContainText(/Properties For Sale/)
  })
})
