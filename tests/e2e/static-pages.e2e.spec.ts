import { test, expect } from '@playwright/test'

/**
 * Static / Informational Pages
 *
 * Covers:
 *  - About page
 *  - Agents listing page
 *  - Locations page
 *  - Projects page
 *  - Privacy Policy page
 *  - Terms of Service page
 *  - Become-an-agent (partner with us) page
 */

test.describe('About Page', () => {
  test('renders h1 heading', async ({ page }) => {
    await page.goto('/about')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })

  test('renders Mission section', async ({ page }) => {
    await page.goto('/about')
    await expect(page.getByRole('heading', { name: /mission/i })).toBeVisible()
  })

  test('has a link to contact page', async ({ page }) => {
    await page.goto('/about')
    await expect(page.getByRole('link', { name: /contact/i })).toBeVisible()
  })

  test('has a link to properties page', async ({ page }) => {
    await page.goto('/about')
    await expect(page.getByRole('link', { name: /properties/i })).toBeVisible()
  })

  test('breadcrumb with Home link is present', async ({ page }) => {
    await page.goto('/about')
    // Breadcrumbs render a Home link
    await expect(page.getByRole('link', { name: /home/i }).first()).toBeVisible()
  })
})

test.describe('Agents Page', () => {
  test('renders the page without error', async ({ page }) => {
    await page.goto('/agents')
    await expect(page).toHaveURL(/\/agents/)
    await expect(page.locator('main')).toBeVisible()
  })

  test('page title contains Oman Property', async ({ page }) => {
    await page.goto('/agents')
    await expect(page).toHaveTitle(/Oman Property/)
  })
})

test.describe('Locations Page', () => {
  test('renders the page without error', async ({ page }) => {
    await page.goto('/locations')
    await expect(page).toHaveURL(/\/locations/)
    await expect(page.locator('main')).toBeVisible()
  })

  test('page title contains Oman Property', async ({ page }) => {
    await page.goto('/locations')
    await expect(page).toHaveTitle(/Oman Property/)
  })
})

test.describe('Projects Page', () => {
  test('renders the page without error', async ({ page }) => {
    await page.goto('/projects')
    await expect(page).toHaveURL(/\/projects/)
    await expect(page.locator('main')).toBeVisible()
  })
})

test.describe('Privacy Policy Page', () => {
  test('renders the page without error', async ({ page }) => {
    await page.goto('/privacy')
    await expect(page).toHaveURL(/\/privacy/)
    await expect(page.locator('main')).toBeVisible()
  })
})

test.describe('Terms of Service Page', () => {
  test('renders the page without error', async ({ page }) => {
    await page.goto('/terms')
    await expect(page).toHaveURL(/\/terms/)
    await expect(page.locator('main')).toBeVisible()
  })
})

test.describe('Become an Agent Page', () => {
  test('renders the page without error', async ({ page }) => {
    await page.goto('/become-an-agent')
    await expect(page).toHaveURL(/\/become-an-agent/)
    await expect(page.locator('main')).toBeVisible()
  })
})
