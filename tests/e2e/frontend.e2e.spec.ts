import { test, expect } from '@playwright/test'

test.describe('Frontend', () => {
  test('homepage renders hero and search', async ({ page }) => {
    // `/` 307-redirects to the active locale (`/en`); Playwright follows it.
    await page.goto('/')

    await expect(page).toHaveTitle(/Oman Property/)
    await expect(page.locator('h1').first()).toContainText(/Find your next home in Oman/)

    // The hero search form. `data-testid` is the stable hook — the old
    // `.search-bar` class no longer exists on the daisyUI-styled form.
    const searchBar = page.getByTestId('search-bar')
    await expect(searchBar).toBeVisible()
    await expect(searchBar.locator('input[name="maxPrice"]')).toBeVisible()
    await expect(searchBar.locator('button[type="submit"]')).toBeVisible()
  })

  test('can navigate to property listing', async ({ page }) => {
    await page.goto('/properties')
    await expect(page.locator('h1').first()).toContainText(/Properties/)
  })
})
