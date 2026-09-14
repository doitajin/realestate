import { test, expect } from '@playwright/test'
import { waitForHydration } from '../helpers/login'

/**
 * The two search entry points:
 *  - the hero search bar on the homepage (`SearchBar`, `data-testid="search-bar"`)
 *  - the filter sidebar on the results page (`FilterPanel`, `<aside>`)
 *
 * Both are client components that build a query string and `router.push` to
 * `/properties/search`, so every assertion checks the resulting URL — that is
 * the contract they actually implement.
 */
test.describe('Property search', () => {
  test('hero search bar submits the chosen filters', async ({ page }) => {
    await page.goto('/')

    const bar = page.getByTestId('search-bar')
    await expect(bar).toBeVisible()
    // Controlled form — wait for handlers before interacting.
    await waitForHydration(page, 'form')

    await bar.locator('select[name="bedrooms"]').selectOption('3')
    await bar.locator('input[name="maxPrice"]').fill('250000')
    await bar.locator('button[type="submit"]').click()

    await page.waitForURL(/\/properties\/search\?/)
    const params = new URL(page.url()).searchParams
    expect(params.get('purpose')).toBe('sale') // default tab
    expect(params.get('bedrooms')).toBe('3')
    expect(params.get('maxPrice')).toBe('250000')

    await expect(page.locator('h1').first()).toContainText(/Properties/)
  })

  test('sidebar filters update the query string and accumulate', async ({ page }) => {
    await page.goto('/properties/search')

    const aside = page.locator('aside').first()
    await expect(aside).toBeVisible()
    await waitForHydration(page, 'aside')

    // Purpose toggle.
    await aside.getByRole('button', { name: /^for rent$/i }).click()
    await expect(page).toHaveURL(/purpose=rent/)

    // Bedroom chip — the earlier choice must survive.
    await aside.getByRole('button', { name: '3+' }).click()
    await expect(page).toHaveURL(/bedrooms=3/)
    await expect(page).toHaveURL(/purpose=rent/)

    // Price is applied on blur, not on keystroke.
    const minPrice = aside.locator('input[type="number"]').first()
    await minPrice.fill('100000')
    await minPrice.blur()
    await expect(page).toHaveURL(/minPrice=100000/)
    await expect(page).toHaveURL(/bedrooms=3/)

    // Reset only appears once something is actually filtered.
    await expect(aside.getByRole('button', { name: /reset/i })).toBeVisible()
  })

  test('results page reflects the query string and explains an empty result set', async ({ page }) => {
    await page.goto('/properties/search?purpose=rent&bedrooms=3&minPrice=100000')

    await expect(page.locator('h1').first()).toContainText(/For Rent/)

    // The sidebar is pre-filled from the URL, not just the heading.
    const aside = page.locator('aside').first()
    await expect(aside.locator('input[type="number"]').first()).toHaveValue('100000')

    // An empty catalogue must render an explanation, never a blank page.
    await expect(page.getByText(/No properties match your search/i).first()).toBeVisible()
  })
})
