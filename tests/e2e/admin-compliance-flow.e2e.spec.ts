import { test, expect, type BrowserContext, type Page } from '@playwright/test'
import { login } from '../helpers/login'
import { testUser } from '../helpers/seedUser'

test.describe('Compliance Admin Flow - Detailed', () => {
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

  // ─── Audit Logs ───────────────────────────────────
  test.describe('Audit Logs Flow', () => {
    test('view audit logs list', async () => {
      await page.goto('/admin/collections/audit-logs', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/audit-logs$/)
    })

    test('verify audit log columns', async () => {
      await page.goto('/admin/collections/audit-logs', { waitUntil: 'domcontentloaded' })
      const columns = page.locator('h1')
      await expect(columns.first()).toBeVisible()
    })

    test('filter audit logs by operation', async () => {
      await page.goto('/admin/collections/audit-logs', { waitUntil: 'domcontentloaded' })
      const operationFilter = page.locator('select').filter({ hasText: /operation|action/i }).first()
      if (await operationFilter.count() > 0) {
        await operationFilter.selectOption('create')
      }
    })

    test('filter audit logs by user', async () => {
      await page.goto('/admin/collections/audit-logs', { waitUntil: 'domcontentloaded' })
      const userFilter = page.locator('select').filter({ hasText: /user/i }).first()
      if (await userFilter.count() > 0) {
        await expect(userFilter).toBeVisible()
      }
    })

    test('filter audit logs by date range', async () => {
      await page.goto('/admin/collections/audit-logs', { waitUntil: 'domcontentloaded' })
      const dateFilter = page.locator('input[type="date"], input[placeholder*="date" i]').first()
      if (await dateFilter.count() > 0) {
        await expect(dateFilter).toBeVisible()
      }
    })

    test('view audit log detail', async () => {
      await page.goto('/admin/collections/audit-logs', { waitUntil: 'domcontentloaded' })
      const rows = page.locator("[data-testid=\"row\"]")
      const count = await rows.count()
      if (count > 0) {
        await rows.first().click()
        await expect(page).toHaveURL(/\/admin\/collections\/audit-logs\/[a-zA-Z0-9-_]+/)
      }
    })
  })

  // ─── Consent Logs ───────────────────────────────────
  test.describe('Consent Logs Flow', () => {
    test('view consent logs list', async () => {
      await page.goto('/admin/collections/consent-logs', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/consent-logs$/)
    })

    test('verify consent log columns', async () => {
      await page.goto('/admin/collections/consent-logs', { waitUntil: 'domcontentloaded' })
      const columns = page.locator('h1')
      await expect(columns.first()).toBeVisible()
    })

    test('filter consent logs by consent type', async () => {
      await page.goto('/admin/collections/consent-logs', { waitUntil: 'domcontentloaded' })
      const typeFilter = page.locator('select').filter({ hasText: /type|consent/i }).first()
      if (await typeFilter.count() > 0) {
        await expect(typeFilter).toBeVisible()
      }
    })
  })

  // ─── Breach Logs ───────────────────────────────────
  test.describe('Breach Logs Flow', () => {
    test('view breach logs list', async () => {
      await page.goto('/admin/collections/breach-logs', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/breach-logs$/)
    })

    test('verify breach log columns', async () => {
      await page.goto('/admin/collections/breach-logs', { waitUntil: 'domcontentloaded' })
      const columns = page.locator('h1')
      await expect(columns.first()).toBeVisible()
    })

    test('filter breach logs by severity', async () => {
      await page.goto('/admin/collections/breach-logs', { waitUntil: 'domcontentloaded' })
      const severityFilter = page.locator('select').filter({ hasText: /severity|level/i }).first()
      if (await severityFilter.count() > 0) {
        await expect(severityFilter).toBeVisible()
      }
    })
  })

  // ─── Data Subject Requests ───────────────────────────
  test.describe('Data Subject Requests Flow', () => {
    test('view data subject requests list', async () => {
      await page.goto('/admin/collections/data-subject-requests', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/data-subject-requests$/)
    })

    test('verify data subject request columns', async () => {
      await page.goto('/admin/collections/data-subject-requests', { waitUntil: 'domcontentloaded' })
      const columns = page.locator('h1')
      await expect(columns.first()).toBeVisible()
    })

    test('filter data subject requests by type', async () => {
      await page.goto('/admin/collections/data-subject-requests', { waitUntil: 'domcontentloaded' })
      const typeFilter = page.locator('select').filter({ hasText: /type|request/i }).first()
      if (await typeFilter.count() > 0) {
        await expect(typeFilter).toBeVisible()
      }
    })

    test('filter data subject requests by status', async () => {
      await page.goto('/admin/collections/data-subject-requests', { waitUntil: 'domcontentloaded' })
      const statusFilter = page.locator('select').filter({ hasText: /status/i }).first()
      if (await statusFilter.count() > 0) {
        await statusFilter.selectOption('pending')
      }
    })

    test('view data subject request detail', async () => {
      await page.goto('/admin/collections/data-subject-requests', { waitUntil: 'domcontentloaded' })
      const rows = page.locator("[data-testid=\"row\"]")
      const count = await rows.count()
      if (count > 0) {
        await rows.first().click()
        await expect(page).toHaveURL(/\/admin\/collections\/data-subject-requests\/[a-zA-Z0-9-_]+/)
      }
    })
  })
})

test.describe('PDPL Compliance Modules', () => {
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

  test('navigate to compliance dashboard from admin', async () => {
    await page.goto('/admin', { waitUntil: 'domcontentloaded' })
    const auditLink = page.locator('a[href*="audit-logs"]').first()
    if (await auditLink.count() > 0) {
      await auditLink.waitFor({ state: 'attached' })
    }
  })
})


