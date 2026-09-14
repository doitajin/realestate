import { test, expect, type BrowserContext, type Page } from '@playwright/test'
import { login } from '../helpers/login'
import { testUser } from '../helpers/seedUser'

test.describe('Admin Panel', () => {
  let page: Page
  let context: BrowserContext

  test.beforeAll(async ({ browser }) => {
    // The shared test user is seeded once by the global setup — just sign in.
    context = await browser.newContext()
    page = await context.newPage()

    // Authenticates once and sets the admin session cookie for every test below.
    await login({ page, user: testUser })
  })

  test.afterAll(async () => {
    await context?.close()
  })

  test('can navigate to dashboard', async () => {
    await page.goto('/admin', { waitUntil: 'domcontentloaded' })
    await expect(page).toHaveURL(/\/admin$/)
    const dashboardArtifact = page.locator('span[title="Dashboard"]').first()
    await expect(dashboardArtifact).toBeVisible()
  })

  test('can navigate to list view', async () => {
    await page.goto('/admin/collections/users', { waitUntil: 'domcontentloaded' })
    await expect(page).toHaveURL(/\/admin\/collections\/users$/)
    const listViewArtifact = page.locator('h1', { hasText: 'Users' }).first()
    await expect(listViewArtifact).toBeVisible()
  })

  test('can navigate to edit view', async () => {
    await page.goto('/admin/collections/users/create', { waitUntil: 'domcontentloaded' })
    await expect(page).toHaveURL(/\/admin\/collections\/users\/[a-zA-Z0-9-_]+/)
    const editViewArtifact = page.locator('input[name="email"]')
    await expect(editViewArtifact).toBeVisible()
  })

  for (const { slug, fields } of [
    { slug: 'site-settings', fields: ['#field-companyName'] },
    {
      slug: 'seo-settings',
      fields: ['#field-defaultTitle', '#field-defaultDescription', '#field-defaultOGImage', '#field-robots'],
    },
  ]) {
    test(`renders ${slug} fields on direct load, reload, and navigation`, async () => {
      const errors: string[] = []
      const onError = (error: Error) => errors.push(error.message)
      page.on('pageerror', onError)
      try {
        await page.goto(`/admin/globals/${slug}`, { waitUntil: 'domcontentloaded' })
        for (const selector of fields) await expect(page.locator(selector)).toBeVisible()

        await page.reload({ waitUntil: 'domcontentloaded' })
        for (const selector of fields) await expect(page.locator(selector)).toBeVisible()

        await page.goto('/admin', { waitUntil: 'domcontentloaded' })

        // Payload's admin nav pins its group headings with `position: sticky`.
        // Once the nav scrolls, that heading sits on top of the link, so a
        // hit-tested click is rejected as "intercepted by …". Dispatch the click
        // instead — it still runs the link's own handler (Next.js client-side
        // navigation), which is exactly what this step is asserting.
        const navLink = page.locator(`a[href="/admin/globals/${slug}"]`).first()
        await navLink.waitFor({ state: 'attached' })
        await navLink.dispatchEvent('click')

        await expect(page).toHaveURL(new RegExp(`/admin/globals/${slug}$`))
        await expect(page.locator('.template-default')).toBeVisible()
        for (const selector of fields) await expect(page.locator(selector)).toBeVisible()
        expect(errors).toEqual([])
      } finally {
        page.off('pageerror', onError)
      }
    })
  }
})
