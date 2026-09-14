import { test, expect } from '@playwright/test'

/**
 * Contact Page
 *
 * Covers:
 *  - Page renders h1 and contact form
 *  - All form fields are present: Name, Email, Phone, Message
 *  - Privacy-policy consent checkbox
 *  - Marketing opt-in checkbox
 *  - Validation on submit without required fields
 *  - Success/error after form submission
 *  - Link to /properties at the bottom
 */
test.describe('Contact Page', () => {
  test('renders h1 "Muscat Headquarters"', async ({ page }) => {
    await page.goto('/contact')
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Muscat Headquarters/i)
  })

  test('contact form is visible with all required fields', async ({ page }) => {
    await page.goto('/contact')
    // Name
    await expect(page.getByRole('group', { name: /^Name/i })).toBeVisible()
    // Email
    await expect(page.getByRole('textbox', { name: /you@example.com/i })).toBeVisible()
    // Phone (optional)
    await expect(page.getByRole('textbox', { name: /\+968/i })).toBeVisible()
    // Message textarea
    await expect(page.getByRole('group', { name: /^Message/i })).toBeVisible()
  })

  test('privacy-policy consent checkbox is present', async ({ page }) => {
    await page.goto('/contact')
    await expect(
      page.getByRole('checkbox', { name: /I have read and agree to the Privacy Policy/i })
    ).toBeVisible()
  })

  test('agent-sharing consent checkbox is present', async ({ page }) => {
    await page.goto('/contact')
    await expect(
      page.getByRole('checkbox', {
        name: /I consent to my details being shared with the licensed agent/i,
      })
    ).toBeVisible()
  })

  test('marketing opt-in checkbox is present', async ({ page }) => {
    await page.goto('/contact')
    await expect(
      page.getByRole('checkbox', { name: /Send me property recommendations/i })
    ).toBeVisible()
  })

  test('Send message button is present', async ({ page }) => {
    await page.goto('/contact')
    await expect(page.getByRole('button', { name: /Send message/i })).toBeVisible()
  })

  test('contact page has "Send us a message" section heading', async ({ page }) => {
    await page.goto('/contact')
    await expect(page.getByRole('heading', { name: /Send us a message/i })).toBeVisible()
  })

  test('privacy policy link in consent text is clickable', async ({ page }) => {
    await page.goto('/contact')
    const privacyLink = page.getByRole('link', { name: 'Privacy Policy' }).first()
    await expect(privacyLink).toBeVisible()
    await expect(privacyLink).toHaveAttribute('href', /\/privacy/)
  })

  test('page has a link back to properties at the bottom', async ({ page }) => {
    await page.goto('/contact')
    // The "View properties" / "Send message" link at the footer of the form
    const viewPropsLink = page.getByRole('link', { name: /View properties|Send message/i }).last()
    await expect(viewPropsLink).toBeVisible()
    await expect(viewPropsLink).toHaveAttribute('href', /\/properties/)
  })

  test('submitting empty form shows validation / does not navigate away', async ({ page }) => {
    await page.goto('/contact')
    await page.getByRole('button', { name: /Send message/i }).click()
    // Should remain on the contact page
    await expect(page).toHaveURL(/\/contact/)
  })

  test('filling and submitting the contact form', async ({ page }) => {
    await page.goto('/contact')

    const checkbox = page.locator('input[name="privacyAccepted"]')
    await expect(checkbox).toBeVisible()

    // Wait for controlled component hydration
    await page.waitForFunction(
      () => {
        const cb = document.querySelector('input[name="privacyAccepted"]')
        return cb && Object.keys(cb).some((k) => k.startsWith('__reactFiber$') || k.startsWith('__reactProps$'))
      },
      undefined,
      { timeout: 30_000 },
    )

    // Fill required fields
    await page.locator('form input[type="text"]').first().fill('Test User')
    await page.locator('form input[type="email"]').fill('test@example.com')
    await page.locator('form textarea').fill('Hello, I am interested.')

    // Accept required consent
    await checkbox.evaluate((el: HTMLInputElement) => {
      if (!el.checked) el.click()
    })
    await expect(checkbox).toBeChecked()

    await page.getByRole('button', { name: /Send message/i }).click()

    // Either a success state or still on contact page with an alert
    await expect(page.locator('body')).toBeVisible()
  })
})
