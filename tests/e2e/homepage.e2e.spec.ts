import { test, expect } from '@playwright/test'

/**
 * Homepage
 *
 * Covers:
 *  - Hero section renders with h1 and search bar
 *  - Hero search form elements: purpose tabs, location, price, bedrooms, submit
 *  - Hero popular-location quick links
 *  - "Browse by location" section
 *  - "Featured properties" section heading
 *  - "Why us" / trust-signals section
 *  - "Latest properties" section
 *  - Testimonials section
 *  - CTA band at the bottom
 */
test.describe('Homepage', () => {
  test('renders page title and h1', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle(/Oman Property/)
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Find your next home in Oman/i)
  })

  test('hero search bar is visible with key controls', async ({ page }) => {
    await page.goto('/')
    const bar = page.getByTestId('search-bar')
    await expect(bar).toBeVisible()
    // Purpose tabs
    await expect(bar.getByRole('button', { name: 'For Sale' })).toBeVisible()
    await expect(bar.getByRole('button', { name: 'For Rent' })).toBeVisible()
    await expect(bar.getByRole('button', { name: 'For Lease' })).toBeVisible()
    // Inputs
    await expect(bar.locator('input[name="maxPrice"]')).toBeVisible()
    // Submit
    await expect(bar.locator('button[type="submit"]')).toBeVisible()
  })

  test('hero popular-location quick-links are visible', async ({ page }) => {
    await page.goto('/')
    const heroSection = page.locator('main').first()
    await expect(heroSection.getByRole('link', { name: 'Muscat' })).toBeVisible()
    await expect(heroSection.getByRole('link', { name: 'Al Mouj' })).toBeVisible()
    await expect(heroSection.getByRole('link', { name: 'Qurum' })).toBeVisible()
  })

  test('Browse by location section heading is visible', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { name: /Browse by location/i }).first()).toBeVisible()
    await expect(page.getByRole('link', { name: /View all locations/i })).toBeVisible()
  })

  test('Featured properties section heading is visible', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { name: /Featured properties/i }).first()).toBeVisible()
  })

  test('Why-us trust section heading is visible', async ({ page }) => {
    await page.goto('/')
    await expect(
      page.getByRole('heading', { name: /Built for trust and transparency/i })
    ).toBeVisible()
    // Browse-properties CTA inside the section
    await expect(page.getByRole('link', { name: /Browse properties/i })).toBeVisible()
  })

  test('Latest properties section heading is visible', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { name: /Latest properties/i }).first()).toBeVisible()
  })

  test('Testimonials section heading is visible', async ({ page }) => {
    await page.goto('/')
    await expect(
      page.getByRole('heading', { name: /Trusted by buyers, tenants and investors/i })
    ).toBeVisible()
  })

  test('CTA band at the bottom is visible', async ({ page }) => {
    await page.goto('/')
    await expect(
      page.getByRole('heading', { name: /Find properties in your favourite area/i })
    ).toBeVisible()
    await expect(page.getByRole('link', { name: /Browse locations/i })).toBeVisible()
  })

  test('clicking a popular location quick-link navigates to filtered search', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: 'Muscat' }).first().click()
    await expect(page).toHaveURL(/\/properties\/search\?location=Muscat/)
  })
})
