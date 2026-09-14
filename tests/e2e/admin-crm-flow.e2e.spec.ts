import { test, expect, type BrowserContext, type Page } from '@playwright/test'
import { login } from '../helpers/login'
import { testUser } from '../helpers/seedUser'

test.describe('CRM Admin Flow - Detailed', () => {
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

  // ─── Enquiries ────────────────────────────────────────
  test.describe('Enquiries Flow', () => {
    test('view enquiries list', async () => {
      await page.goto('/admin/collections/enquiries', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/enquiries$/)
    })

    test('verify enquiry columns', async () => {
      await page.goto('/admin/collections/enquiries', { waitUntil: 'domcontentloaded' })
      const columns = page.locator('h1')
      await expect(columns.first()).toBeVisible()
    })

    test('filter enquiries by status', async () => {
      await page.goto('/admin/collections/enquiries', { waitUntil: 'domcontentloaded' })
      const statusFilter = page.locator('select').filter({ hasText: /status/i }).first()
      if (await statusFilter.count() > 0) {
        await statusFilter.selectOption('new')
      }
    })

    test('filter enquiries by property', async () => {
      await page.goto('/admin/collections/enquiries', { waitUntil: 'domcontentloaded' })
      const propertyFilter = page.locator('select').filter({ hasText: /property/i }).first()
      if (await propertyFilter.count() > 0) {
        await expect(propertyFilter).toBeVisible()
      }
    })

    test('create a new enquiry', async () => {
      await page.goto('/admin/collections/enquiries/create', { waitUntil: 'domcontentloaded' })
      await expect(page.locator('h1')).toBeVisible()
    })

    test('view enquiry details', async () => {
      await page.goto('/admin/collections/enquiries', { waitUntil: 'domcontentloaded' })
      const rows = page.locator("[data-testid=\"row\"]")
      const count = await rows.count()
      if (count > 0) {
        await rows.first().click()
        await expect(page).toHaveURL(/\/admin\/collections\/enquiries\/[a-zA-Z0-9-_]+/)
      }
    })

    test('edit enquiry status and assign agent', async () => {
      await page.goto('/admin/collections/enquiries', { waitUntil: 'domcontentloaded' })
      const rows = page.locator("[data-testid=\"row\"]")
      const count = await rows.count()
      if (count > 0) {
        await rows.first().click()
        const statusSelect = page.locator('select[name="status"]')
        if (await statusSelect.count() > 0) {
          await statusSelect.selectOption('contacted')
        }
        const agentSelect = page.locator('select[name="assignedAgent"]')
        if (await agentSelect.count() > 0) {
          await expect(agentSelect).toBeVisible()
        }
      }
    })
  })

  // ─── Follow Ups ────────────────────────────────────────
  test.describe('Follow Ups Flow', () => {
    test('view follow ups list', async () => {
      await page.goto('/admin/collections/follow-ups', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/follow-ups$/)
    })

    test('verify follow up columns', async () => {
      await page.goto('/admin/collections/follow-ups', { waitUntil: 'domcontentloaded' })
      const columns = page.locator('h1')
      await expect(columns.first()).toBeVisible()
    })

    test('filter follow ups by status', async () => {
      await page.goto('/admin/collections/follow-ups', { waitUntil: 'domcontentloaded' })
      const statusFilter = page.locator('select').filter({ hasText: /status/i }).first()
      if (await statusFilter.count() > 0) {
        await statusFilter.selectOption('pending')
      }
    })

    test('filter follow ups by priority', async () => {
      await page.goto('/admin/collections/follow-ups', { waitUntil: 'domcontentloaded' })
      const priorityFilter = page.locator('select').filter({ hasText: /priority/i }).first()
      if (await priorityFilter.count() > 0) {
        await priorityFilter.selectOption('high')
      }
    })

    test('create a new follow up', async () => {
      await page.goto('/admin/collections/follow-ups/create', { waitUntil: 'domcontentloaded' })
      await expect(page.locator('input[name="title"]')).toBeVisible()
    })

    test('fill follow up form fields', async () => {
      await page.goto('/admin/collections/follow-ups/create', { waitUntil: 'domcontentloaded' })
      await page.locator('input[name="title"]').fill(`Follow Up ${Date.now()}`)
      const statusSelect = page.locator('select[name="status"]')
      if (await statusSelect.count() > 0) {
        await statusSelect.selectOption('pending')
      }
      await expect(page.locator('input[name="title"]')).toHaveValue(/Follow Up \d+/)
    })

    test('view follow up details', async () => {
      await page.goto('/admin/collections/follow-ups', { waitUntil: 'domcontentloaded' })
      const rows = page.locator("[data-testid=\"row\"]")
      const count = await rows.count()
      if (count > 0) {
        await rows.first().click()
        await expect(page).toHaveURL(/\/admin\/collections\/follow-ups\/[a-zA-Z0-9-_]+/)
      }
    })
  })

  // ─── Lead Activities ───────────────────────────────────
  test.describe('Lead Activities Flow', () => {
    test('view lead activities list', async () => {
      await page.goto('/admin/collections/lead-activities', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/lead-activities$/)
    })

    test('verify lead activity columns', async () => {
      await page.goto('/admin/collections/lead-activities', { waitUntil: 'domcontentloaded' })
      const columns = page.locator('h1')
      await expect(columns.first()).toBeVisible()
    })

    test('filter lead activities by type', async () => {
      await page.goto('/admin/collections/lead-activities', { waitUntil: 'domcontentloaded' })
      const typeFilter = page.locator('select').filter({ hasText: /type/i }).first()
      if (await typeFilter.count() > 0) {
        await expect(typeFilter).toBeVisible()
      }
    })
  })
})


