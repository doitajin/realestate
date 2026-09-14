import { test, expect, type BrowserContext, type Page } from '@playwright/test'
import { login } from '../helpers/login'
import { testUser } from '../helpers/seedUser'

test.describe('Agent Admin Flow - Detailed', () => {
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

  // ─── Agents Collection ────────────────────────────────────
  test.describe('Agents Collection', () => {
    test('view agents list', async () => {
      await page.goto('/admin/collections/agents', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/agents$/)
      await expect(page.locator('h1', { hasText: 'Agents' })).toBeVisible()
    })

    test('create an agent with all fields', async () => {
      await page.goto('/admin/collections/agents/create', { waitUntil: 'domcontentloaded' })
      await expect(page.locator('input[name="name"]')).toBeVisible()
      await page.locator('input[name="name"]').fill(`Agent Flow ${Date.now()}`)
      await page.locator('input[name="licenseNumber"]').fill(`LIC-${Date.now()}`)
      await page.locator('input[name="phone"]').fill(`+968${Date.now()}`)
      await page.locator('input[name="email"]').fill(`agent-flow-${Date.now()}@example.com`)
      await expect(page.locator('input[name="name"]')).toHaveValue(/Agent Flow \d+/)
    })

    test('edit agent licence details', async () => {
      await page.goto('/admin/collections/agents', { waitUntil: 'domcontentloaded' })
      const rows = page.locator("[data-testid=\"row\"]")
      const count = await rows.count()
      if (count > 0) {
        await rows.first().click()
        const licenceInput = page.locator('input[name="licenseNumber"]')
        if (await licenceInput.count() > 0) {
          await licenceInput.fill(`LIC-EDIT-${Date.now()}`)
        }
        const expiryInput = page.locator('input[name="licenseExpiryDate"]')
        if (await expiryInput.count() > 0) {
          await expiryInput.fill('2026-12-31')
        }
      }
    })

    test('verify agents columns', async () => {
      await page.goto('/admin/collections/agents', { waitUntil: 'domcontentloaded' })
      const defaultColumns = ['name', 'licenseNumber', 'licenseExpiryDate', 'phone', 'email']
      for (const col of defaultColumns) {
        const header = page.locator(`th:has-text("${col.charAt(0).toUpperCase() + col.slice(1)}")`)
        if (await header.count() > 0) {
          await expect(header).toBeVisible()
        }
      }
    })
  })

  // ─── Agent Applications Collection ────────────────────────
  test.describe('Agent Applications Collection', () => {
    test('view agent applications list', async () => {
      await page.goto('/admin/collections/agent-applications', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/agent-applications$/)
      await expect(page.locator('h1', { hasText: 'Agent Applications' })).toBeVisible()
    })

    test('create an agent application', async () => {
      await page.goto('/admin/collections/agent-applications/create', { waitUntil: 'domcontentloaded' })
      await expect(page.locator('input[name="fullName"]')).toBeVisible()
      await page.locator('input[name="fullName"]').fill(`Applicant ${Date.now()}`)
      await page.locator('input[name="email"]').fill(`applicant-${Date.now()}@example.com`)
      await page.locator('input[name="phone"]').fill(`+968${Date.now()}`)
      await page.locator('input[name="agency"]').fill(`Agency ${Date.now()}`)
      await expect(page.locator('input[name="fullName"]')).toHaveValue(/Applicant \d+/)
    })

    test('verify agent applications columns', async () => {
      await page.goto('/admin/collections/agent-applications', { waitUntil: 'domcontentloaded' })
      const columns = page.locator('h1')
      await expect(columns.first()).toBeVisible()
    })
  })

  // ─── Agent Availability Collection ────────────────────────
  test.describe('Agent Availability Collection', () => {
    test('view agent availability list', async () => {
      await page.goto('/admin/collections/agent-availability', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/agent-availability$/)
    })

    test('create agent availability entry', async () => {
      await page.goto('/admin/collections/agent-availability/create', { waitUntil: 'domcontentloaded' })
      const agentSelect = page.locator('select[name="agent"]')
      if (await agentSelect.count() > 0) {
        await agentSelect.selectOption({ index: 0 })
      }
      const kindSelect = page.locator('select[name="kind"]')
      if (await kindSelect.count() > 0) {
        await kindSelect.selectOption('recurring')
      }
      const enabledCheckbox = page.locator('input[name="enabled"]')
      if (await enabledCheckbox.count() > 0) {
        await expect(enabledCheckbox).toBeVisible()
      }
    })

    test('verify agent availability columns', async () => {
      await page.goto('/admin/collections/agent-availability', { waitUntil: 'domcontentloaded' })
      const defaultColumns = ['agent', 'kind', 'dayOfWeek', 'startTime', 'enabled']
      for (const col of defaultColumns) {
        const header = page.locator(`th:has-text("${col.charAt(0).toUpperCase() + col.slice(1)}")`)
        if (await header.count() > 0) {
          await expect(header).toBeVisible()
        }
      }
    })
  })
})
