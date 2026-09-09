import { test, expect, Page } from '@playwright/test'
import { login } from '../helpers/login'
import { seedTestUser, cleanupTestUser, testUser } from '../helpers/seedUser'

test.describe('Admin Panel', () => {
  let page: Page

  test.beforeAll(async ({ browser }, testInfo) => {
    await seedTestUser()

    const context = await browser.newContext()
    page = await context.newPage()

    await login({ page, user: testUser })
  })

  test.afterAll(async () => {
    await cleanupTestUser()
  })

  test('can navigate to dashboard', async () => {
    await page.goto('http://localhost:3000/admin')
    await expect(page).toHaveURL('http://localhost:3000/admin')
    const dashboardArtifact = page.locator('span[title="Dashboard"]').first()
    await expect(dashboardArtifact).toBeVisible()
  })

  test('can navigate to list view', async () => {
    await page.goto('http://localhost:3000/admin/collections/users')
    await expect(page).toHaveURL('http://localhost:3000/admin/collections/users')
    const listViewArtifact = page.locator('h1', { hasText: 'Users' }).first()
    await expect(listViewArtifact).toBeVisible()
  })

  test('can navigate to edit view', async () => {
    await page.goto('http://localhost:3000/admin/collections/users/create')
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
        await page.goto(`http://localhost:3000/admin/globals/${slug}`)
        for (const selector of fields) await expect(page.locator(selector)).toBeVisible()

        await page.reload()
        for (const selector of fields) await expect(page.locator(selector)).toBeVisible()

        await page.goto('http://localhost:3000/admin')
        await page.locator(`a[href="/admin/globals/${slug}"]`).first().click()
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
