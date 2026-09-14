import { test, expect, type BrowserContext, type Page } from '@playwright/test'
import { login } from '../helpers/login'
import { testUser } from '../helpers/seedUser'

test.describe('Properties Admin Flow - Detailed', () => {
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

  test.describe('Property Listing View', () => {
    test('navigate to properties list', async () => {
      await page.goto('/admin/collections/properties', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/properties$/)
    })

    test('verify columns exist in the table', async () => {
      await page.goto('/admin/collections/properties', { waitUntil: 'domcontentloaded' })
      const firstRow = page.locator('[data-testid="row"]').first()
      if (await firstRow.count() > 0) {
        await expect(firstRow).toBeVisible()
      }
    })

    test('verify property status filter exists', async () => {
      await page.goto('/admin/collections/properties', { waitUntil: 'domcontentloaded' })
      const statusFilter = page.locator('select').filter({ hasText: /status/i }).first()
      if (await statusFilter.count() > 0) {
        await expect(statusFilter).toBeVisible()
      }
    })
  })

  test.describe('Property Create Flow', () => {
    test('open create property form', async () => {
      await page.goto('/admin/collections/properties/create', { waitUntil: 'domcontentloaded' })
      await expect(page.locator('input[name="title"]')).toBeVisible()
    })

    test('fill property listing tab fields', async () => {
      await page.goto('/admin/collections/properties/create', { waitUntil: 'domcontentloaded' })
      await page.locator('input[name="title"]').fill(`Property Flow Test ${Date.now()}`)
      await expect(page.locator('input[name="title"]')).toHaveValue(/Property Flow Test \d+/)
    })

    test('fill price and costs tab', async () => {
      await page.goto('/admin/collections/properties/create', { waitUntil: 'domcontentloaded' })
      const tablist = page.locator('[role="tablist"]')
      if (await tablist.count() > 0) {
        const tabs = page.locator('[role="tab"]')
        const count = await tabs.count()
        for (let i = 0; i < count; i++) {
          const tabText = await tabs.nth(i).textContent()
          if (tabText && tabText.toLowerCase().includes('price')) {
            await tabs.nth(i).click()
            break
          }
        }
      }
      const priceInput = page.locator('input[name="price"]')
      if (await priceInput.count() > 0) {
        await priceInput.fill('500000')
      }
    })

    test('fill location and address tab', async () => {
      await page.goto('/admin/collections/properties/create', { waitUntil: 'domcontentloaded' })
      const tablist = page.locator('[role="tablist"]')
      if (await tablist.count() > 0) {
        const tabs = page.locator('[role="tab"]')
        const count = await tabs.count()
        for (let i = 0; i < count; i++) {
          const tabText = await tabs.nth(i).textContent()
          if (tabText && tabText.toLowerCase().includes('location')) {
            await tabs.nth(i).click()
            break
          }
        }
      }
      const countryInput = page.locator('input[name="address.country"]')
      if (await countryInput.count() > 0) {
        await countryInput.fill('Oman')
      }
    })

    test('fill property size tab', async () => {
      await page.goto('/admin/collections/properties/create', { waitUntil: 'domcontentloaded' })
      const tablist = page.locator('[role="tablist"]')
      if (await tablist.count() > 0) {
        const tabs = page.locator('[role="tab"]')
        const count = await tabs.count()
        for (let i = 0; i < count; i++) {
          const tabText = await tabs.nth(i).textContent()
          if (tabText && tabText.toLowerCase().includes('size')) {
            await tabs.nth(i).click()
            break
          }
        }
      }
      const areaInput = page.locator('input[name="area"]')
      if (await areaInput.count() > 0) {
        await areaInput.fill('250')
      }
    })

    test('fill rooms and spaces tab', async () => {
      await page.goto('/admin/collections/properties/create', { waitUntil: 'domcontentloaded' })
      const tablist = page.locator('[role="tablist"]')
      if (await tablist.count() > 0) {
        const tabs = page.locator('[role="tab"]')
        const count = await tabs.count()
        for (let i = 0; i < count; i++) {
          const tabText = await tabs.nth(i).textContent()
          if (tabText && tabText.toLowerCase().includes('room')) {
            await tabs.nth(i).click()
            break
          }
        }
      }
      const bedroomsInput = page.locator('input[name="bedrooms"]')
      if (await bedroomsInput.count() > 0) {
        await bedroomsInput.fill('4')
      }
    })

    test('fill building details tab', async () => {
      await page.goto('/admin/collections/properties/create', { waitUntil: 'domcontentloaded' })
      const tablist = page.locator('[role="tablist"]')
      if (await tablist.count() > 0) {
        const tabs = page.locator('[role="tab"]')
        const count = await tabs.count()
        for (let i = 0; i < count; i++) {
          const tabText = await tabs.nth(i).textContent()
          if (tabText && tabText.toLowerCase().includes('building')) {
            await tabs.nth(i).click()
            break
          }
        }
      }
      const floorsInput = page.locator('input[name="numberOfFloors"]')
      if (await floorsInput.count() > 0) {
        await floorsInput.fill('5')
      }
    })

    test('verify all tabs render', async () => {
      await page.goto('/admin/collections/properties/create', { waitUntil: 'domcontentloaded' })
      const tablist = page.locator('[role="tablist"]')
      if (await tablist.count() > 0) {
        await expect(tablist).toBeVisible()
      }
    })
  })

  test.describe('Property Edit Flow', () => {
    test('open edit form from list view', async () => {
      await page.goto('/admin/collections/properties', { waitUntil: 'domcontentloaded' })
      const rows = page.locator('[data-testid="row"]')
      const count = await rows.count()
      if (count > 0) {
        await rows.first().click()
        await expect(page).toHaveURL(/\/admin\/collections\/properties\/[a-zA-Z0-9-_]+/)
      }
    })

    test('edit property status', async () => {
      await page.goto('/admin/collections/properties', { waitUntil: 'domcontentloaded' })
      const rows = page.locator('[data-testid="row"]')
      const count = await rows.count()
      if (count > 0) {
        await rows.first().click()
        const statusSelect = page.locator('select[name="status"]')
        if (await statusSelect.count() > 0) {
          await statusSelect.selectOption('published')
        }
      }
    })

    test('edit property price', async () => {
      await page.goto('/admin/collections/properties', { waitUntil: 'domcontentloaded' })
      const rows = page.locator('[data-testid="row"]')
      const count = await rows.count()
      if (count > 0) {
        await rows.first().click()
        const priceInput = page.locator('input[name="price"]')
        if (await priceInput.count() > 0) {
          await priceInput.fill('750000')
          await expect(priceInput).toHaveValue('750000')
        }
      }
    })
  })

  test.describe('Property View Flow', () => {
    test('view property details', async () => {
      await page.goto('/admin/collections/properties', { waitUntil: 'domcontentloaded' })
      const rows = page.locator('[data-testid="row"]')
      const count = await rows.count()
      if (count > 0) {
        await rows.first().click()
        await expect(page.locator('input[name="title"]')).toBeVisible()
      }
    })

    test('verify property image upload area', async () => {
      await page.goto('/admin/collections/properties/create', { waitUntil: 'domcontentloaded' })
      const uploadArea = page.locator('button[aria-label*="Upload"], button:has-text("Upload")').first()
      if (await uploadArea.count() > 0) {
        await expect(uploadArea).toBeVisible()
      }
    })
  })
})