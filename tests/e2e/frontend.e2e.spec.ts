import { test, expect } from '@playwright/test'

test.describe('Frontend', () => {
  test('homepage renders hero and search', async ({ page }) => {
    await page.goto('http://localhost:3000')
    await expect(page).toHaveTitle(/Real Estate Portal/)
    await expect(page.locator('h1').first()).toContainText(/Find your place in Oman/)
    await expect(page.locator('.search-bar')).toBeVisible()
  })

  test('can navigate to property listing', async ({ page }) => {
    await page.goto('http://localhost:3000/properties')
    await expect(page.locator('h1')).toContainText(/Properties for Sale/)
  })
})
