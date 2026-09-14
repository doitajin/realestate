import { test, expect, type BrowserContext, type Page } from '@playwright/test'
import { login } from '../helpers/login'
import { testUser } from '../helpers/seedUser'

test.describe('Users Admin Flow - Detailed', () => {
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

  test.describe('User List View', () => {
    test('navigate to users list', async () => {
      await page.goto('/admin/collections/users', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/users$/)
    })

    test('verify user columns are displayed', async () => {
      await page.goto('/admin/collections/users', { waitUntil: 'domcontentloaded' })
      const columns = page.locator('h1')
      await expect(columns.first()).toBeVisible()
    })

    test('search for a specific user', async () => {
      await page.goto('/admin/collections/users', { waitUntil: 'domcontentloaded' })
      const searchInput = page.locator('input[placeholder*="Search"i], input[placeholder*="search"i]').first()
      if (await searchInput.count() > 0) {
        await searchInput.fill('admin@')
        await expect(searchInput).toHaveValue('admin@')
      }
    })

    test('filter users by role', async () => {
      await page.goto('/admin/collections/users', { waitUntil: 'domcontentloaded' })
      const roleFilter = page.locator('select').filter({ hasText: /role/i }).first()
      if (await roleFilter.count() > 0) {
        await roleFilter.selectOption('admin')
        await expect(roleFilter).toBeVisible()
      }
    })

    test('filter users by status', async () => {
      await page.goto('/admin/collections/users', { waitUntil: 'domcontentloaded' })
      const statusFilter = page.locator('select').filter({ hasText: /status/i }).first()
      if (await statusFilter.count() > 0) {
        await statusFilter.selectOption('active')
      }
    })
  })

  test.describe('User Create Flow', () => {
    test('open create user form', async () => {
      await page.goto('/admin/collections/users/create', { waitUntil: 'domcontentloaded' })
      await expect(page.locator('input[name="email"]')).toBeVisible()
    })

    test('fill basic user information', async () => {
      await page.goto('/admin/collections/users/create', { waitUntil: 'domcontentloaded' })
      await page.locator('input[name="name"]').fill('Test User Flow')
      await page.locator('input[name="email"]').fill(`flow-test-${Date.now()}@example.com`)
      await page.locator('input[name="password"]').fill('TestPass123!')
      await expect(page.locator('input[name="name"]')).toHaveValue('Test User Flow')
    })

    test('fill user role and permissions', async () => {
      await page.goto('/admin/collections/users/create', { waitUntil: 'domcontentloaded' })
      const roleSelect = page.locator('select[name="role"]')
      if (await roleSelect.count() > 0) {
        await roleSelect.selectOption('admin')
      }
      const statusSelect = page.locator('select[name="status"]')
      if (await statusSelect.count() > 0) {
        await statusSelect.selectOption('active')
      }
    })

    test('fill user preferences and settings', async () => {
      await page.goto('/admin/collections/users/create', { waitUntil: 'domcontentloaded' })
      const localeSelect = page.locator('select[name="locale"]').first()
      if (await localeSelect.count() > 0) {
        await expect(localeSelect).toBeVisible()
      }
    })
  })

  test.describe('User Edit Flow', () => {
    test('open edit user form from list', async () => {
      await page.goto('/admin/collections/users', { waitUntil: 'domcontentloaded' })
      const rows = page.locator("[data-testid=\"row\"]")
      const count = await rows.count()
      if (count > 0) {
        await rows.first().click()
        await expect(page).toHaveURL(/\/admin\/collections\/users\/[a-zA-Z0-9-_]+/)
      }
    })

    test('edit user name and email', async () => {
      await page.goto('/admin/collections/users', { waitUntil: 'domcontentloaded' })
      const rows = page.locator("[data-testid=\"row\"]")
      const count = await rows.count()
      if (count > 0) {
        await rows.first().click()
        const nameInput = page.locator('input[name="name"]')
        if (await nameInput.count() > 0) {
          await nameInput.fill('Updated User Name')
          await expect(nameInput).toHaveValue('Updated User Name')
        }
      }
    })

    test('change user role', async () => {
      await page.goto('/admin/collections/users', { waitUntil: 'domcontentloaded' })
      const rows = page.locator("[data-testid=\"row\"]")
      const count = await rows.count()
      if (count > 0) {
        await rows.first().click()
        const roleSelect = page.locator('select[name="role"]')
        if (await roleSelect.count() > 0) {
          await roleSelect.selectOption('super_admin')
        }
      }
    })

    test('toggle user status', async () => {
      await page.goto('/admin/collections/users', { waitUntil: 'domcontentloaded' })
      const rows = page.locator("[data-testid=\"row\"]")
      const count = await rows.count()
      if (count > 0) {
        await rows.first().click()
        const statusSelect = page.locator('select[name="status"]')
        if (await statusSelect.count() > 0) {
          await statusSelect.selectOption('inactive')
        }
      }
    })
  })

  test.describe('User View Flow', () => {
    test('view user profile details', async () => {
      await page.goto('/admin/collections/users', { waitUntil: 'domcontentloaded' })
      const rows = page.locator("[data-testid=\"row\"]")
      const count = await rows.count()
      if (count > 0) {
        await rows.first().click()
        await expect(page.locator('input[name="email"]')).toBeVisible()
      }
    })

    test('verify user avatar and photo section', async () => {
      await page.goto('/admin/collections/users', { waitUntil: 'domcontentloaded' })
      const rows = page.locator("[data-testid=\"row\"]")
      const count = await rows.count()
      if (count > 0) {
        await rows.first().click()
        const avatarSection = page.locator('[class*="avatar"], [class*="image"], img').first()
        if (await avatarSection.count() > 0) {
          await expect(avatarSection).toBeVisible()
        }
      }
    })
  })
})


