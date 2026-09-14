import { test, expect } from '@playwright/test'

/**
 * Navigation & Global UI
 *
 * Covers:
 *  - Root URL redirect to active locale
 *  - Site header nav links
 *  - Footer link groups
 *  - Theme (dark/light) toggle persistence
 *  - Language switcher presence
 *  - Skip-to-content accessible landmark
 */
test.describe('Navigation & Global UI', () => {
  test('root URL redirects to locale homepage', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveURL(/\/en/)
    await expect(page).toHaveTitle(/Oman Property/)
  })

  test('site logo links back to home', async ({ page }) => {
    await page.goto('/properties')
    await page.getByRole('link', { name: /Oman Property/i }).first().click()
    await expect(page).toHaveURL(/\/en$/)
  })

  test('header contains primary nav links', async ({ page }) => {
    await page.goto('/')
    const nav = page.locator('header').first()
    await expect(nav.getByRole('link', { name: 'Properties' })).toBeVisible()
    await expect(nav.getByRole('link', { name: 'Projects' })).toBeVisible()
    await expect(nav.getByRole('link', { name: 'Developers' })).toBeVisible()
    await expect(nav.getByRole('link', { name: 'Locations' })).toBeVisible()
    await expect(nav.getByRole('link', { name: 'Agents' })).toBeVisible()
  })

  test('header shows login and sign-up links when unauthenticated', async ({ page }) => {
    await page.goto('/')
    const banner = page.locator('header').first()
    await expect(banner.getByRole('link', { name: 'Login' })).toBeVisible()
    await expect(banner.getByRole('link', { name: 'Sign up' })).toBeVisible()
  })

  test('dark-mode toggle button is present and labeled', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('button', { name: /Switch to dark mode/i })).toBeVisible()
  })

  test('language switch button is present', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('button', { name: /Switch language/i })).toBeVisible()
  })

  test('skip-to-content link targets #main', async ({ page }) => {
    await page.goto('/')
    const skip = page.getByRole('link', { name: /Skip to content/i })
    await expect(skip).toBeAttached()
    await expect(skip).toHaveAttribute('href', '#main')
  })

  test('footer displays legal links', async ({ page }) => {
    await page.goto('/')
    const footer = page.locator('footer').first()
    await expect(footer.getByRole('link', { name: 'Privacy Policy' })).toBeVisible()
    await expect(footer.getByRole('link', { name: 'Terms of Service' })).toBeVisible()
  })

  test('footer Discover section links to property categories', async ({ page }) => {
    await page.goto('/')
    const footer = page.locator('footer').first()
    await expect(footer.getByRole('link', { name: 'All Properties' })).toBeVisible()
    await expect(footer.getByRole('link', { name: 'For Sale' })).toBeVisible()
    await expect(footer.getByRole('link', { name: 'For Rent' })).toBeVisible()
    await expect(footer.getByRole('link', { name: 'New Developments' })).toBeVisible()
  })

  test('clicking Properties nav link navigates to the listings page', async ({ page }) => {
    await page.goto('/')
    await page.locator('header').getByRole('link', { name: 'Properties' }).first().click()
    await expect(page).toHaveURL(/\/en\/properties/)
    await expect(page.getByRole('heading', { name: /Properties/i }).first()).toBeVisible()
  })

  test('theme persists to dark after setting via localStorage', async ({ page }) => {
    await page.goto('/')
    await page.evaluate(() => localStorage.setItem('theme', 'dark'))
    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark', { timeout: 15_000 })
  })

  test('theme reverts when set to light via localStorage', async ({ page }) => {
    await page.goto('/')
    await page.evaluate(() => localStorage.setItem('theme', 'light'))
    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(page.locator('html')).not.toHaveAttribute('data-theme', 'dark', { timeout: 15_000 })
  })
})
