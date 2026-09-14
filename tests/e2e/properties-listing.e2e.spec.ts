import { test, expect } from '@playwright/test'

/**
 * Properties Listing Page (/properties)
 *
 * Covers:
 *  - Page renders h1 and filter sidebar
 *  - Filter sidebar controls: purpose buttons, location, type, price range, bedrooms, furnished, near-me
 *  - Sort-by dropdown
 *  - Empty-state message when no results
 *  - Purpose filter URL-reflects correctly
 *  - Price filter is applied on blur
 */
test.describe('Properties Listing Page', () => {
  test('renders h1 and filter sidebar', async ({ page }) => {
    await page.goto('/properties')
    await expect(page.getByRole('heading', { level: 1 }).first()).toContainText(/Properties/i)
    await expect(page.locator('aside').first()).toBeVisible()
  })

  test('filter sidebar has Filters heading', async ({ page }) => {
    await page.goto('/properties')
    await expect(page.getByRole('heading', { name: 'Filters' })).toBeVisible()
  })

  test('sidebar contains purpose group with For Sale / For Rent / For Lease buttons', async ({ page }) => {
    await page.goto('/properties')
    const sidebar = page.locator('aside').first()
    await expect(sidebar.getByRole('button', { name: 'For Sale' })).toBeVisible()
    await expect(sidebar.getByRole('button', { name: 'For Rent' })).toBeVisible()
    await expect(sidebar.getByRole('button', { name: 'For Lease' })).toBeVisible()
  })

  test('sidebar contains Location, Type and Price Range filter groups', async ({ page }) => {
    await page.goto('/properties')
    const sidebar = page.locator('aside').first()
    await expect(sidebar.getByRole('group', { name: 'Location' })).toBeVisible()
    await expect(sidebar.getByRole('group', { name: 'Type' })).toBeVisible()
    await expect(sidebar.getByRole('group', { name: 'Price range' })).toBeVisible()
  })

  test('sidebar contains Bedrooms chip buttons', async ({ page }) => {
    await page.goto('/properties')
    const sidebar = page.locator('aside').first()
    await expect(sidebar.getByRole('group', { name: 'Bedrooms' })).toBeVisible()
    await expect(sidebar.getByRole('button', { name: '3+' })).toBeVisible()
  })

  test('sidebar contains Furnished dropdown', async ({ page }) => {
    await page.goto('/properties')
    const sidebar = page.locator('aside').first()
    await expect(sidebar.getByRole('group', { name: 'Furnished' })).toBeVisible()
    await expect(sidebar.getByRole('combobox').filter({ hasText: /Any Furnishing/i })).toBeVisible()
  })

  test('sidebar has Apply and Use my location buttons', async ({ page }) => {
    await page.goto('/properties')
    const sidebar = page.locator('aside').first()
    await expect(sidebar.getByRole('button', { name: 'Apply' })).toBeVisible()
    await expect(sidebar.getByRole('button', { name: /Use my location/i })).toBeVisible()
  })

  test('sort-by dropdown is visible', async ({ page }) => {
    await page.goto('/properties')
    await expect(page.getByRole('combobox', { name: 'Sort by' })).toBeVisible()
  })

  test('empty state message is shown when no properties match', async ({ page }) => {
    await page.goto('/properties')
    // Fresh DB has 0 listings
    await expect(
      page.getByRole('heading', { name: /No properties match your search/i }).first()
    ).toBeVisible()
    await expect(page.getByRole('link', { name: /Clear all filters/i })).toBeVisible()
  })

  test('clicking For Rent button updates URL to purpose=rent', async ({ page }) => {
    await page.goto('/properties')
    const sidebar = page.locator('aside').first()
    await sidebar.getByRole('button', { name: 'For Rent' }).click()
    await expect(page).toHaveURL(/purpose=rent/)
    await expect(page.getByRole('heading', { level: 1 }).first()).toContainText(/For Rent/i)
  })

  test('clicking For Lease button updates URL to purpose=lease', async ({ page }) => {
    await page.goto('/properties')
    const sidebar = page.locator('aside').first()
    await sidebar.getByRole('button', { name: 'For Lease' }).click()
    await expect(page).toHaveURL(/purpose=lease/)
  })

  test('selecting a bedroom chip updates URL to bedrooms=3', async ({ page }) => {
    await page.goto('/properties')
    const sidebar = page.locator('aside').first()
    await sidebar.getByRole('button', { name: '3+' }).click()
    await expect(page).toHaveURL(/bedrooms=3/)
  })

  test('min price filter updates URL when blurred', async ({ page }) => {
    await page.goto('/properties')
    const sidebar = page.locator('aside').first()
    const minPrice = sidebar.locator('input[type="number"]').first()
    await minPrice.fill('50000')
    await minPrice.blur()
    await expect(page).toHaveURL(/minPrice=50000/)
  })

  test('max price filter updates URL when blurred', async ({ page }) => {
    await page.goto('/properties')
    const sidebar = page.locator('aside').first()
    const maxPrice = sidebar.locator('input[type="number"]').nth(1)
    await maxPrice.fill('300000')
    await maxPrice.blur()
    await expect(page).toHaveURL(/maxPrice=300000/)
  })

  test('sort-by dropdown changes order param in URL', async ({ page }) => {
    await page.goto('/properties')
    await page.getByRole('combobox', { name: 'Sort by' }).selectOption({ label: 'Price: low to high' })
    await expect(page).toHaveURL(/sort=/)
  })

  test('pre-loading with purpose=rent shows For Rent heading', async ({ page }) => {
    await page.goto('/properties?purpose=rent')
    await expect(page.getByRole('heading', { level: 1 }).first()).toContainText(/For Rent/i)
  })

  test('clear all filters link returns to /properties', async ({ page }) => {
    await page.goto('/properties?purpose=rent&bedrooms=3')
    const clearLink = page.getByRole('link', { name: /Clear all filters/i }).first()
    await expect(clearLink).toBeVisible()
    await clearLink.click()
    await expect(page).toHaveURL(/\/properties$/)
  })

  test('multiple filters accumulate in URL', async ({ page }) => {
    await page.goto('/properties')
    const sidebar = page.locator('aside').first()

    await sidebar.getByRole('button', { name: 'For Rent' }).click()
    await expect(page).toHaveURL(/purpose=rent/)

    await sidebar.getByRole('button', { name: '3+' }).click()
    await expect(page).toHaveURL(/purpose=rent/)
    await expect(page).toHaveURL(/bedrooms=3/)
  })
})
