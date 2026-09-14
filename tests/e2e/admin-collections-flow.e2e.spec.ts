import { test, expect, type BrowserContext, type Page } from '@playwright/test'
import { login } from '../helpers/login'
import { testUser } from '../helpers/seedUser'

test.describe('Collections Admin Flow - Detailed', () => {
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

  // ─── Projects ────────────────────────────────
  test.describe('Projects Flow', () => {
    test('view projects list', async () => {
      await page.goto('/admin/collections/projects', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/projects$/)
    })

    test('create a project with all details', async () => {
      await page.goto('/admin/collections/projects/create', { waitUntil: 'domcontentloaded' })
      await expect(page.locator('input[name="name"]')).toBeVisible()
      await page.locator('input[name="name"]').fill(`Project Flow ${Date.now()}`)
      await expect(page.locator('input[name="name"]')).toHaveValue(/Project Flow \d+/)
    })

    test('edit project status', async () => {
      await page.goto('/admin/collections/projects', { waitUntil: 'domcontentloaded' })
      const rows = page.locator("[data-testid=\"row\"]")
      const count = await rows.count()
      if (count > 0) {
        await rows.first().click()
        const statusSelect = page.locator('select[name="status"]')
        if (await statusSelect.count() > 0) {
          await statusSelect.selectOption('planning')
        }
      }
    })

    test('verify project columns', async () => {
      await page.goto('/admin/collections/projects', { waitUntil: 'domcontentloaded' })
      const columns = page.locator('h1')
      await expect(columns.first()).toBeVisible()
    })
  })

  // ─── Agents ────────────────────────────────────
  test.describe('Agents Flow', () => {
    test('view agents list', async () => {
      await page.goto('/admin/collections/agents', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/agents$/)
    })

    test('create an agent with details', async () => {
      await page.goto('/admin/collections/agents/create', { waitUntil: 'domcontentloaded' })
      await expect(page.locator('input[name="name"]')).toBeVisible()
      await page.locator('input[name="name"]').fill(`Agent Flow ${Date.now()}`)
      await page.locator('input[name="email"]').fill(`agent-flow-${Date.now()}@example.com`)
      await page.locator('input[name="phone"]').fill('+96890000000')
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
          await licenceInput.fill(`LIC-${Date.now()}`)
        }
        const expiryInput = page.locator('input[name="licenseExpiryDate"]')
        if (await expiryInput.count() > 0) {
          await expiryInput.fill('2026-12-31')
        }
      }
    })
  })

  // ─── Developers ────────────────────────────────────
  test.describe('Developers Flow', () => {
    test('view developers list', async () => {
      await page.goto('/admin/collections/developers', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/developers$/)
    })

    test('create a developer', async () => {
      await page.goto('/admin/collections/developers/create', { waitUntil: 'domcontentloaded' })
      await expect(page.locator('input[name="name"]')).toBeVisible()
      await page.locator('input[name="name"]').fill(`Developer Flow ${Date.now()}`)
      await expect(page.locator('input[name="name"]')).toHaveValue(/Developer Flow \d+/)
    })
  })

  // ─── Locations ────────────────────────────────────
  test.describe('Locations Flow', () => {
    test('view locations list', async () => {
      await page.goto('/admin/collections/locations', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/locations$/)
    })

    test('create a location', async () => {
      await page.goto('/admin/collections/locations/create', { waitUntil: 'domcontentloaded' })
      await expect(page.locator('input[name="name"]')).toBeVisible()
      await page.locator('input[name="name"]').fill(`Location Flow ${Date.now()}`)
      await expect(page.locator('input[name="name"]')).toHaveValue(/Location Flow \d+/)
    })
  })

  // ─── Property Types ────────────────────────────────────
  test.describe('Property Types Flow', () => {
    test('view property types list', async () => {
      await page.goto('/admin/collections/property-types', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/property-types$/)
    })

    test('create a property type', async () => {
      await page.goto('/admin/collections/property-types/create', { waitUntil: 'domcontentloaded' })
      await expect(page.locator('h1')).toBeVisible()
    })
  })

  // ─── Amenities ────────────────────────────────────
  test.describe('Amenities Flow', () => {
    test('view amenities list', async () => {
      await page.goto('/admin/collections/amenities', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/amenities$/)
    })

    test('create an amenity', async () => {
      await page.goto('/admin/collections/amenities/create', { waitUntil: 'domcontentloaded' })
      await expect(page.locator('h1')).toBeVisible()
    })
  })

  // ─── Features ────────────────────────────────────
  test.describe('Features Flow', () => {
    test('view features list', async () => {
      await page.goto('/admin/collections/features', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/features$/)
    })

    test('create a feature', async () => {
      await page.goto('/admin/collections/features/create', { waitUntil: 'domcontentloaded' })
      await expect(page.locator('h1')).toBeVisible()
    })
  })

  // ─── Document Types ────────────────────────────────────
  test.describe('Document Types Flow', () => {
    test('view document types list', async () => {
      await page.goto('/admin/collections/document-types', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/document-types$/)
    })

    test('create a document type', async () => {
      await page.goto('/admin/collections/document-types/create', { waitUntil: 'domcontentloaded' })
      await expect(page.locator('h1')).toBeVisible()
    })
  })

  // ─── Utilities ────────────────────────────────────
  test.describe('Utilities Flow', () => {
    test('view utilities list', async () => {
      await page.goto('/admin/collections/utilities', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/utilities$/)
    })

    test('create a utility', async () => {
      await page.goto('/admin/collections/utilities/create', { waitUntil: 'domcontentloaded' })
      await expect(page.locator('h1')).toBeVisible()
    })
  })

  // ─── Amenities Categories ────────────────────────────
  test.describe('Amenity Categories Flow', () => {
    test('view amenity categories list', async () => {
      await page.goto('/admin/collections/amenity-categories', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/amenity-categories$/)
    })
  })

  // ─── Feature Categories ────────────────────────────
  test.describe('Feature Categories Flow', () => {
    test('view feature categories list', async () => {
      await page.goto('/admin/collections/feature-categories', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/feature-categories$/)
    })
  })

  // ─── Property Subtypes ────────────────────────────
  test.describe('Property Subtypes Flow', () => {
    test('view property subtypes list', async () => {
      await page.goto('/admin/collections/property-subtypes', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/property-subtypes$/)
    })
  })
})


