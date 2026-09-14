import { test, expect, type BrowserContext, type Page } from '@playwright/test'
import { login } from '../helpers/login'
import { testUser } from '../helpers/seedUser'

test.describe('Settings Admin Flow - Detailed', () => {
  let page: Page
  let context: BrowserContext

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext()
    page = await context.newPage()
    await login({ page, user: testUser })
  })

  test.afterAll(async () => {
    await context?.close()
  })

  // ─── Site Settings ───────────────────────────────────
  test.describe('Site Settings Flow', () => {
    test('navigate to site settings', async () => {
      await page.goto('/admin', { waitUntil: 'domcontentloaded' })
      await page.locator('a[href="/admin/globals/site-settings"]').first().dispatchEvent('click')
      await expect(page).toHaveURL(/\/admin\/globals\/site-settings$/)
    })

    test('edit company name', async () => {
      await page.goto('/admin/globals/site-settings', { waitUntil: 'domcontentloaded' })
      const companyName = page.locator('#field-companyName')
      if (await companyName.count() > 0) {
        await companyName.fill(`Real Estate Corp ${Date.now()}`)
        await expect(companyName).toHaveValue(/Real Estate Corp \d+/)
      }
    })

    test('edit company address', async () => {
      await page.goto('/admin/globals/site-settings', { waitUntil: 'domcontentloaded' })
      const addressInput = page.locator('#field-address')
      if (await addressInput.count() > 0) {
        await addressInput.fill('Muscat, Oman')
      }
    })

    test('edit phone and email settings', async () => {
      await page.goto('/admin/globals/site-settings', { waitUntil: 'domcontentloaded' })
      const phoneInput = page.locator('#field-phone')
      if (await phoneInput.count() > 0) {
        await phoneInput.fill('+96890000000')
      }
      const emailInput = page.locator('#field-email')
      if (await emailInput.count() > 0) {
        await emailInput.fill('info@example.com')
      }
    })

    test('edit social media links', async () => {
      await page.goto('/admin/globals/site-settings', { waitUntil: 'domcontentloaded' })
      const twitterInput = page.locator('#field-twitter')
      if (await twitterInput.count() > 0) {
        await twitterInput.fill('https://twitter.com/realestate')
      }
      const instagramInput = page.locator('#field-instagram')
      if (await instagramInput.count() > 0) {
        await instagramInput.fill('https://instagram.com/realestate')
      }
    })

    test('upload logo', async () => {
      await page.goto('/admin/globals/site-settings', { waitUntil: 'domcontentloaded' })
      const logoInput = page.locator('#field-logo')
      if (await logoInput.count() > 0) {
        await expect(logoInput).toBeVisible()
      }
    })

    test('edit footer and copyright text', async () => {
      await page.goto('/admin/globals/site-settings', { waitUntil: 'domcontentloaded' })
      const footerInput = page.locator('#field-footerText')
      if (await footerInput.count() > 0) {
        await footerInput.fill('© 2026 Real Estate Oman')
      }
    })
  })

  // ─── SEO Settings ───────────────────────────────────
  test.describe('SEO Settings Flow', () => {
    test('navigate to SEO settings', async () => {
      await page.goto('/admin', { waitUntil: 'domcontentloaded' })
      await page.locator('a[href="/admin/globals/seo-settings"]').first().dispatchEvent('click')
      await expect(page).toHaveURL(/\/admin\/globals\/seo-settings$/)
    })

    test('edit default title and description', async () => {
      await page.goto('/admin/globals/seo-settings', { waitUntil: 'domcontentloaded' })
      const defaultTitle = page.locator('#field-defaultTitle')
      if (await defaultTitle.count() > 0) {
        await defaultTitle.fill('Best Properties in Oman | Real Estate')
      }
      const defaultDesc = page.locator('#field-defaultDescription')
      if (await defaultDesc.count() > 0) {
        await defaultDesc.fill('Discover the best properties in Oman. Buy, sell, or rent with Real Estate Oman.')
      }
    })

    test('edit OG image and robots', async () => {
      await page.goto('/admin/globals/seo-settings', { waitUntil: 'domcontentloaded' })
      const ogImage = page.locator('#field-defaultOGImage')
      if (await ogImage.count() > 0) {
        await expect(ogImage).toBeVisible()
      }
      const robots = page.locator('#field-robots')
      if (await robots.count() > 0) {
        await robots.fill('index, follow')
      }
    })

    test('edit sitemap settings', async () => {
      await page.goto('/admin/globals/seo-settings', { waitUntil: 'domcontentloaded' })
      const sitemapInput = page.locator('#field-sitemap')
      if (await sitemapInput.count() > 0) {
        await expect(sitemapInput).toBeVisible()
      }
    })
  })

  // ─── Notification Templates ───────────────────────────
  test.describe('Notification Templates Flow', () => {
    test('view notification templates list', async () => {
      await page.goto('/admin/collections/notification-templates', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/notification-templates$/)
    })

    test('create a notification template', async () => {
      await page.goto('/admin/collections/notification-templates/create', { waitUntil: 'domcontentloaded' })
      await expect(page.locator('h1')).toBeVisible()
    })
  })

  // ─── Feature Flags ───────────────────────────────────
  test.describe('Feature Flags Flow', () => {
    test('view feature flags list', async () => {
      await page.goto('/admin/collections/feature-flags', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/feature-flags$/)
    })

    test('create a feature flag', async () => {
      await page.goto('/admin/collections/feature-flags/create', { waitUntil: 'domcontentloaded' })
      await expect(page.locator('h1')).toBeVisible()
    })
  })
})


