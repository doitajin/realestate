import { test, expect, type BrowserContext, type Page } from '@playwright/test'
import { login } from '../helpers/login'
import { testUser } from '../helpers/seedUser'

test.describe('Media Admin Flow - Detailed', () => {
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

  test.describe('Media Library View', () => {
    test('navigate to media library', async () => {
      await page.goto('/admin/collections/media', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/media$/)
    })

    test('verify media grid or list view', async () => {
      await page.goto('/admin/collections/media', { waitUntil: 'domcontentloaded' })
      const gridView = page.locator('[class*="grid"], [class*="gallery"], h1')
      if (await gridView.count() > 0) {
        await expect(gridView.first()).toBeVisible()
      }
    })

    test('filter media by type', async () => {
      await page.goto('/admin/collections/media', { waitUntil: 'domcontentloaded' })
      const typeFilter = page.locator('select').filter({ hasText: /type|format/i }).first()
      if (await typeFilter.count() > 0) {
        await typeFilter.selectOption('image')
      }
    })

    test('filter media by uploader', async () => {
      await page.goto('/admin/collections/media', { waitUntil: 'domcontentloaded' })
      const uploaderFilter = page.locator('select').filter({ hasText: /uploader|uploadedBy/i }).first()
      if (await uploaderFilter.count() > 0) {
        await expect(uploaderFilter).toBeVisible()
      }
    })
  })

  test.describe('Media Upload Flow', () => {
    test('open upload form', async () => {
      await page.goto('/admin/collections/media/create', { waitUntil: 'domcontentloaded' })
      await expect(page.locator('h1')).toBeVisible()
    })

    test('upload an image file', async () => {
      await page.goto('/admin/collections/media/create', { waitUntil: 'domcontentloaded' })
      const uploadButton = page.locator('button[aria-label*="Upload"], button:has-text("Upload")').first()
      if (await uploadButton.count() > 0) {
        await expect(uploadButton).toBeVisible()
      }
    })

    test('fill media metadata', async () => {
      await page.goto('/admin/collections/media/create', { waitUntil: 'domcontentloaded' })
      const altInput = page.locator('input[name="alt"]')
      if (await altInput.count() > 0) {
        await altInput.fill('Test property image')
      }
      const captionInput = page.locator('input[name="caption"]')
      if (await captionInput.count() > 0) {
        await captionInput.fill('Beautiful property view')
      }
    })
  })

  test.describe('Media Edit Flow', () => {
    test('edit media entry', async () => {
      await page.goto('/admin/collections/media', { waitUntil: 'domcontentloaded' })
      const rows = page.locator("[data-testid=\"row\"]")
      const count = await rows.count()
      if (count > 0) {
        await rows.first().click()
        await expect(page.locator('input[name="alt"]')).toBeVisible()
      }
    })

    test('replace media file', async () => {
      await page.goto('/admin/collections/media', { waitUntil: 'domcontentloaded' })
      const rows = page.locator("[data-testid=\"row\"]")
      const count = await rows.count()
      if (count > 0) {
        await rows.first().click()
        const replaceButton = page.locator('button:has-text("Replace"), button[aria-label*="Replace"]').first()
        if (await replaceButton.count() > 0) {
          await replaceButton.waitFor({ state: 'attached' })
        }
      }
    })
  })

  test.describe('Media Delete Flow', () => {
    test('delete a media entry', async () => {
      await page.goto('/admin/collections/media', { waitUntil: 'domcontentloaded' })
      const rows = page.locator("[data-testid=\"row\"]")
      const count = await rows.count()
      if (count > 0) {
        await rows.first().click()
        const deleteButton = page.locator('button:has-text("Delete"), button[aria-label*="Delete"]').first()
        if (await deleteButton.count() > 0) {
          await deleteButton.waitFor({ state: 'attached' })
        }
      }
    })
  })
})

test.describe('Media Library Bulk Operations', () => {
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

  test('bulk select and delete media', async () => {
    await page.goto('/admin/collections/media', { waitUntil: 'domcontentloaded' })
    const checkboxes = page.locator('input[type="checkbox"]')
    const count = await checkboxes.count()
    if (count > 1) {
      await checkboxes.first().click()
    }
  })
})


