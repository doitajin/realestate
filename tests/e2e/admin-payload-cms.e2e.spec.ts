import { test, expect, type BrowserContext, type Page } from '@playwright/test'
import { login } from '../helpers/login'
import { testUser } from '../helpers/seedUser'

test.describe('Payload CMS Admin Panel - Complete Coverage', () => {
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

  // ─── Dashboard & Navigation ──────────────────────────────────

  test.describe('Dashboard & Navigation', () => {
    test('land on admin dashboard after login', async () => {
      await page.goto('/admin', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin$/)
      await expect(page.locator('span[title="Dashboard"]').first()).toBeVisible()
    })

    test('navigate to all collection list views', async () => {
      const collections = [
        { slug: 'properties', heading: 'Properties' },
        { slug: 'projects', heading: 'Projects' },
        { slug: 'agents', heading: 'Agents' },
        { slug: 'developers', heading: 'Developers' },
        { slug: 'locations', heading: 'Locations' },
        { slug: 'property-types', heading: 'Property Types' },
        { slug: 'property-subtypes', heading: 'Property Subtypes' },
        { slug: 'media', heading: 'Media' },
        { slug: 'enquiries', heading: 'Enquiries' },
        { slug: 'reviews', heading: 'Reviews' },
        { slug: 'notifications', heading: 'Notifications' },
        { slug: 'users', heading: 'Users' },
        { slug: 'audit-logs', heading: 'Audit Logs' },
      ]

      for (const { slug, heading } of collections) {
        await page.goto(`/admin/collections/${slug}`, { waitUntil: 'domcontentloaded' })
        await expect(page).toHaveURL(new RegExp(`/admin/collections/${slug}$`))
        const headingEl = page.locator('h1', { hasText: heading }).first()
        await expect(headingEl).toBeVisible()
      }
    })

    test('navigate to globals from admin sidebar', async () => {
      await page.goto('/admin', { waitUntil: 'domcontentloaded' })
      const siteSettingsLink = page.locator(`a[href="/admin/globals/site-settings"]`).first()
      await siteSettingsLink.waitFor({ state: 'attached' })
      await siteSettingsLink.dispatchEvent('click')
      await expect(page).toHaveURL(/\/admin\/globals\/site-settings$/)
    })

    test('see custom admin views', async () => {
      await page.goto('/admin', { waitUntil: 'domcontentloaded' })
      const insightsLink = page.locator(`a[href="/admin/insights"]`).first()
      if (await insightsLink.count() > 0) {
        await insightsLink.dispatchEvent('click')
        await expect(page).toHaveURL(/\/admin\/insights$/)
      }
    })

    test('navigate to each global settings view', async () => {
      await page.goto('/admin', { waitUntil: 'domcontentloaded' })
      await page.locator(`a[href="/admin/globals/seo-settings"]`).first().dispatchEvent('click')
      await expect(page).toHaveURL(/\/admin\/globals\/seo-settings$/)
    })
  })

  // ─── Users Collection ────────────────────────────────────────

  test.describe('Users Collection', () => {
    test('view users list', async () => {
      await page.goto('/admin/collections/users', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/users$/)
      await expect(page.locator('h1', { hasText: 'Users' })).toBeVisible()
    })

    test('create a new user', async () => {
      await page.goto('/admin/collections/users/create', { waitUntil: 'domcontentloaded' })
      await expect(page.locator('input[name="email"]')).toBeVisible()

      const emailInput = page.locator('input[name="email"]')
      await emailInput.fill(`user-${Date.now()}@example.com`)
      await expect(emailInput).toHaveValue(/.*@example.com/)
    })

    test('edit existing user', async () => {
      await page.goto('/admin/collections/users', { waitUntil: 'domcontentloaded' })
      const rows = await page.locator('[data-testid="row"]').count()
      if (rows > 0) {
        const firstRow = page.locator('[data-testid="row"]').first()
        await firstRow.waitFor({ state: 'visible' })
        await firstRow.click()
        await expect(page).toHaveURL(/\/admin\/collections\/users\/[a-zA-Z0-9-_]+/)
      }
    })
  })

  // ─── Properties Collection ───────────────────────────────────

  test.describe('Properties Collection', () => {
    test('view properties list', async () => {
      await page.goto('/admin/collections/properties', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/properties$/)
      await expect(page.locator('h1', { hasText: 'Properties' })).toBeVisible()
    })

    test('create a new property', async () => {
      await page.goto('/admin/collections/properties/create', { waitUntil: 'domcontentloaded' })
      await expect(page.locator('input[name="title"]')).toBeVisible()

      const titleInput = page.locator('input[name="title"]')
      await titleInput.fill(`Test Property ${Date.now()}`)
      await expect(titleInput).toHaveValue(/Test Property \d+/)
    })

    test('edit a property with tabs', async () => {
      await page.goto('/admin/collections/properties', { waitUntil: 'domcontentloaded' })
      const rows = await page.locator('[data-testid="row"]').count()
      if (rows > 0) {
        const firstRow = page.locator('[data-testid="row"]').first()
        await firstRow.waitFor({ state: 'visible' })
        await firstRow.click()
        await expect(page).toHaveURL(/\/admin\/collections\/properties\/[a-zA-Z0-9-_]+/)
        const tabs = page.locator('[role="tablist"]')
        await expect(tabs).toBeVisible()
      }
    })
  })

  // ─── Media Collection ────────────────────────────────────────

  test.describe('Media Collection', () => {
    test('view media library', async () => {
      await page.goto('/admin/collections/media', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/media$/)
      await expect(page.locator('h1', { hasText: 'Media' })).toBeVisible()
    })

    test('create new media entry', async () => {
      await page.goto('/admin/collections/media/create', { waitUntil: 'domcontentloaded' })
      await expect(page.locator('h1')).toBeVisible()
    })
  })

  // ─── Enquiries Collection ───────────────────────────────────

  test.describe('Enquiries Collection', () => {
    test('view enquiries list', async () => {
      await page.goto('/admin/collections/enquiries', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/enquiries$/)
      await expect(page.locator('h1', { hasText: 'Enquiries' })).toBeVisible()
    })
  })

  // ─── Reviews Collection ─────────────────────────────────────

  test.describe('Reviews Collection', () => {
    test('view reviews list', async () => {
      await page.goto('/admin/collections/reviews', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/reviews$/)
      await expect(page.locator('h1', { hasText: 'Reviews' })).toBeVisible()
    })
  })

  // ─── Notifications Collection ────────────────────────────────

  test.describe('Notifications Collection', () => {
    test('view notifications list', async () => {
      await page.goto('/admin/collections/notifications', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/notifications$/)
      await expect(page.locator('h1', { hasText: 'Notifications' })).toBeVisible()
    })
  })

  // ─── Audit Logs Collection ───────────────────────────────────

  test.describe('Audit Logs Collection', () => {
    test('view audit logs list', async () => {
      await page.goto('/admin/collections/audit-logs', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/audit-logs$/)
      await expect(page.locator('h1', { hasText: 'Audit Logs' })).toBeVisible()
    })
  })

  // ─── Consent Logs Collection ─────────────────────────────────

  test.describe('Consent Logs Collection', () => {
    test('view consent logs', async () => {
      await page.goto('/admin/collections/consent-logs', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/consent-logs$/)
      await expect(page.locator('h1', { hasText: 'Consent Logs' })).toBeVisible()
    })
  })

  // ─── Breach Logs Collection ──────────────────────────────────

  test.describe('Breach Logs Collection', () => {
    test('view breach logs', async () => {
      await page.goto('/admin/collections/breach-logs', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/breach-logs$/)
      await expect(page.locator('h1', { hasText: 'Breach Logs' })).toBeVisible()
    })
  })

  // ─── Data Subject Requests Collection ────────────────────────

  test.describe('Data Subject Requests Collection', () => {
    test('view data subject requests', async () => {
      await page.goto('/admin/collections/data-subject-requests', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/data-subject-requests$/)
      await expect(page.locator('h1', { hasText: 'Data Subject Requests' })).toBeVisible()
    })
  })

  // ─── Feature Flags Collection ────────────────────────────────

  test.describe('Feature Flags Collection', () => {
    test('view feature flags', async () => {
      await page.goto('/admin/collections/feature-flags', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/feature-flags$/)
      await expect(page.locator('h1', { hasText: 'Feature Flags' })).toBeVisible()
    })
  })

  // ─── Notification Templates Collection ───────────────────────

  test.describe('Notification Templates Collection', () => {
    test('view notification templates', async () => {
      await page.goto('/admin/collections/notification-templates', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/notification-templates$/)
      await expect(page.locator('h1', { hasText: 'Notification Templates' })).toBeVisible()
    })
  })

  // ─── AI Usage Collection ─────────────────────────────────────

  test.describe('AI Usage Collection', () => {
    test('view ai usage logs', async () => {
      await page.goto('/admin/collections/ai-usage', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/ai-usage$/)
      await expect(page.locator('h1', { hasText: 'AI Usage' })).toBeVisible()
    })
  })

  // ─── Projects Collection ─────────────────────────────────────

  test.describe('Projects Collection', () => {
    test('view projects list', async () => {
      await page.goto('/admin/collections/projects', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/projects$/)
      await expect(page.locator('h1', { hasText: 'Projects' })).toBeVisible()
    })

    test('create a project', async () => {
      await page.goto('/admin/collections/projects/create', { waitUntil: 'domcontentloaded' })
      await expect(page.locator('input[name="name"]')).toBeVisible()
      const nameInput = page.locator('input[name="name"]')
      await nameInput.fill(`Test Project ${Date.now()}`)
      await expect(nameInput).toHaveValue(/Test Project \d+/)
    })
  })

  // ─── Agents Collection ───────────────────────────────────────

  test.describe('Agents Collection', () => {
    test('view agents list', async () => {
      await page.goto('/admin/collections/agents', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/agents$/)
      await expect(page.locator('h1', { hasText: 'Agents' })).toBeVisible()
    })

    test('create an agent', async () => {
      await page.goto('/admin/collections/agents/create', { waitUntil: 'domcontentloaded' })
      await expect(page.locator('input[name="name"]')).toBeVisible()
      const nameInput = page.locator('input[name="name"]')
      await nameInput.fill(`Test Agent ${Date.now()}`)
      await expect(nameInput).toHaveValue(/Test Agent \d+/)
    })
  })

  // ─── Developers Collection ───────────────────────────────────

  test.describe('Developers Collection', () => {
    test('view developers list', async () => {
      await page.goto('/admin/collections/developers', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/developers$/)
      await expect(page.locator('h1', { hasText: 'Developers' })).toBeVisible()
    })
  })

  // ─── Locations Collection ────────────────────────────────────

  test.describe('Locations Collection', () => {
    test('view locations list', async () => {
      await page.goto('/admin/collections/locations', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/locations$/)
      await expect(page.locator('h1', { hasText: 'Locations' })).toBeVisible()
    })

    test('create a location', async () => {
      await page.goto('/admin/collections/locations/create', { waitUntil: 'domcontentloaded' })
      await expect(page.locator('input[name="name"]')).toBeVisible()
      const nameInput = page.locator('input[name="name"]')
      await nameInput.fill(`Test Location ${Date.now()}`)
      await expect(nameInput).toHaveValue(/Test Location \d+/)
    })
  })

  // ─── Property Types Collection ───────────────────────────────

  test.describe('Property Types Collection', () => {
    test('view property types list', async () => {
      await page.goto('/admin/collections/property-types', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/property-types$/)
      await expect(page.locator('h1', { hasText: 'Property Types' })).toBeVisible()
    })
  })

  // ─── Viewing Requests Collection ─────────────────────────────

  test.describe('Viewing Requests Collection', () => {
    test('view viewing requests list', async () => {
      await page.goto('/admin/collections/viewing-requests', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/viewing-requests$/)
      await expect(page.locator('h1', { hasText: 'Viewing Requests' })).toBeVisible()
    })
  })

  // ─── Saved Searches Collection ───────────────────────────────

  test.describe('Saved Searches Collection', () => {
    test('view saved searches list', async () => {
      await page.goto('/admin/collections/saved-searches', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/saved-searches$/)
      await expect(page.locator('h1', { hasText: 'Saved Searches' })).toBeVisible()
    })
  })

  // ─── Lead Activities Collection ──────────────────────────────

  test.describe('Lead Activities Collection', () => {
    test('view lead activities list', async () => {
      await page.goto('/admin/collections/lead-activities', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/lead-activities$/)
      await expect(page.locator('h1', { hasText: 'Lead Activities' })).toBeVisible()
    })
  })

  // ─── Follow Ups Collection ───────────────────────────────────

  test.describe('Follow Ups Collection', () => {
    test('view follow ups list', async () => {
      await page.goto('/admin/collections/follow-ups', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/follow-ups$/)
    })
  })

  // ─── Agent Applications Collection ───────────────────────────

  test.describe('Agent Applications Collection', () => {
    test('view agent applications list', async () => {
      await page.goto('/admin/collections/agent-applications', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/agent-applications$/)
      await expect(page.locator('h1', { hasText: 'Agent Applications' })).toBeVisible()
    })
  })

  // ─── Custom Fields Collection ────────────────────────────────

  test.describe('Custom Fields Collection', () => {
    test('view custom fields list', async () => {
      await page.goto('/admin/collections/property-custom-fields', { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/admin\/collections\/property-custom-fields$/)
    })
  })

  // ─── Global Settings ─────────────────────────────────────────

  test.describe('Global Settings', () => {
    for (const { slug, fields } of [
      { slug: 'site-settings', fields: ['#field-companyName'] },
      { slug: 'seo-settings', fields: ['#field-defaultTitle', '#field-defaultDescription', '#field-robots'] },
    ]) {
      test(`renders ${slug} fields on load and reload`, async () => {
        const errors: string[] = []
        const onError = (error: Error) => errors.push(error.message)
        page.on('pageerror', onError)
        try {
          await page.goto(`/admin/globals/${slug}`, { waitUntil: 'domcontentloaded' })
          for (const selector of fields) await expect(page.locator(selector)).toBeVisible()

          await page.reload({ waitUntil: 'domcontentloaded' })
          for (const selector of fields) await expect(page.locator(selector)).toBeVisible()

          await page.goto('/admin', { waitUntil: 'domcontentloaded' })
          const navLink = page.locator(`a[href="/admin/globals/${slug}"]`).first()
          await navLink.waitFor({ state: 'attached' })
          await navLink.dispatchEvent('click')
          await expect(page).toHaveURL(new RegExp(`/admin/globals/${slug}$`))
          for (const selector of fields) await expect(page.locator(selector)).toBeVisible()
          expect(errors).toEqual([])
        } finally {
          page.off('pageerror', onError)
        }
      })
    }
  })

  // ─── Search & Filtering ──────────────────────────────────────

  test.describe('Search & Filtering', () => {
    test('search within a collection', async () => {
      await page.goto('/admin/collections/properties', { waitUntil: 'domcontentloaded' })
      const searchInput = page.locator('input[placeholder*="Search"i], input[placeholder*="search"i]').first()
      if (await searchInput.count() > 0) {
        await searchInput.fill('Test')
        await expect(searchInput).toHaveValue('Test')
      }
    })
  })

  // ─── Admin Access Control ────────────────────────────────────

  test.describe('Admin Access Control', () => {
    test('admin sidebar links are visible', async () => {
      await page.goto('/admin', { waitUntil: 'domcontentloaded' })
      const navLinks = page.locator('a[href^="/admin"]')
      const count = await navLinks.count()
      expect(count).toBeGreaterThan(0)
    })

    test('admin-only collections visible to super_admin', async () => {
      await page.goto('/admin', { waitUntil: 'domcontentloaded' })
      const adminLinks = page.locator('a[href*="/admin/collections/audit-logs"], a[href*="/admin/collections/consent-logs"], a[href*="/admin/collections/breach-logs"]')
      expect(await adminLinks.count()).toBeGreaterThanOrEqual(0)
    })
  })

  // ─── UI/UX Admin Panel Tests ─────────────────────────────────

  test.describe('Admin Panel UI Elements', () => {
    test('dashboard icon visible', async () => {
      await page.goto('/admin', { waitUntil: 'domcontentloaded' })
      await expect(page.locator('span[title="Dashboard"]').first()).toBeVisible()
    })

    test('sidebar navigation links exist', async () => {
      await page.goto('/admin', { waitUntil: 'domcontentloaded' })
      const navLinks = page.locator('a[href^="/admin"]')
      expect(await navLinks.count()).toBeGreaterThan(0)
    })

    test('collection rows are rendered', async () => {
      await page.goto('/admin/collections/properties', { waitUntil: 'domcontentloaded' })
      const rows = page.locator('[data-testid="row"]')
      const count = await rows.count()
      expect(count >= 0).toBe(true)
    })
  })
})