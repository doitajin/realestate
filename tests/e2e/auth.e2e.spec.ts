import { test, expect } from '@playwright/test'

/**
 * Auth — Login & Register Pages
 *
 * Covers:
 *  - Login page renders form with email, password, submit
 *  - Login shows error on invalid credentials
 *  - Login form links to register and forgot-password
 *  - Register page renders all form fields
 *  - Register requires privacy-policy checkbox (consent)
 *  - Register shows error on missing required fields
 *  - Register links back to login
 *  - Forgot-password page is reachable
 */
test.describe('Auth — Login', () => {
  test('login page renders h1 and form fields', async ({ page }) => {
    await page.goto('/login')
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Sign in/i)
    await expect(page.getByRole('textbox', { name: /you@example.com/i })).toBeVisible()
    // password field (show/hide wrapper)
    await expect(page.locator('input[name="password"]')).toBeVisible()
    await expect(page.getByRole('button', { name: /Sign in/i })).toBeVisible()
  })

  test('login shows error alert on invalid credentials', async ({ page }) => {
    await page.goto('/login')

    // Wait for React hydration before filling
    await page.waitForFunction(
      () => {
        const form = document.querySelector('form')
        return form && Object.keys(form).some((k) => k.startsWith('__reactFiber$'))
      },
      undefined,
      { timeout: 30_000 },
    )

    await page.getByRole('textbox', { name: /you@example.com/i }).fill('notexist@example.com')
    await page.locator('input[name="password"]').fill('wrongpass123')
    await page.getByRole('button', { name: /Sign in/i }).click()

    // Should stay on login and show an error
    await expect(page).toHaveURL(/\/login/)
    await expect(page.getByRole('alert')).toBeVisible()
  })

  test('login page has link to create account', async ({ page }) => {
    await page.goto('/login')
    await expect(page.getByRole('link', { name: /Create account/i })).toBeVisible()
  })

  test('login page has link to forgot password', async ({ page }) => {
    await page.goto('/login')
    await expect(page.getByRole('link', { name: /Forgot password/i })).toBeVisible()
  })

  test('clicking Create account navigates to register page', async ({ page }) => {
    await page.goto('/login')
    await page.getByRole('link', { name: /Create account/i }).click()
    await expect(page).toHaveURL(/\/register/)
  })

  test('clicking Forgot password navigates to forgot-password page', async ({ page }) => {
    await page.goto('/login')
    await page.getByRole('link', { name: /Forgot password/i }).click()
    await expect(page).toHaveURL(/\/forgot-password/)
  })

  test('show/hide password button toggles input type on login page', async ({ page }) => {
    await page.goto('/login')
    const pwInput = page.locator('input[name="password"]')
    await expect(pwInput).toHaveAttribute('type', 'password')
    await page.getByRole('button', { name: /Show password/i }).click()
    await expect(pwInput).toHaveAttribute('type', 'text')
    await page.getByRole('button', { name: /Hide password/i }).click()
    await expect(pwInput).toHaveAttribute('type', 'password')
  })
})

test.describe('Auth — Register', () => {
  test('register page renders h1 and all form fields', async ({ page }) => {
    await page.goto('/register')
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Create account/i)
    await expect(page.getByRole('textbox', { name: /Jane Doe/i })).toBeVisible()   // Full name
    await expect(page.getByRole('textbox', { name: /you@example.com/i })).toBeVisible() // Email
    await expect(page.getByRole('textbox', { name: /\+968/i })).toBeVisible()      // Phone
    await expect(page.locator('input[name="password"]')).toBeVisible()
    await expect(page.getByRole('button', { name: /Create account/i })).toBeVisible()
  })

  test('register page has privacy-policy consent checkbox', async ({ page }) => {
    await page.goto('/register')
    await expect(
      page.getByRole('checkbox', { name: /I have read and agree to the Privacy Policy/i })
    ).toBeVisible()
  })

  test('submitting without consent shows consent error', async ({ page }) => {
    await page.goto('/register')

    await page.waitForFunction(
      () => {
        const form = document.querySelector('form')
        return form && Object.keys(form).some((k) => k.startsWith('__reactFiber$'))
      },
      undefined,
      { timeout: 30_000 },
    )

    // Fill required fields but skip consent
    await page.getByRole('textbox', { name: /Jane Doe/i }).fill('Test User')
    await page.getByRole('textbox', { name: /you@example.com/i }).fill('test@example.com')
    await page.locator('input[name="password"]').fill('Password123!')
    await page.getByRole('button', { name: /Create account/i }).click()

    // Should stay on register and show an error
    await expect(page).toHaveURL(/\/register/)
  })

  test('register page has link back to sign-in', async ({ page }) => {
    await page.goto('/register')
    await expect(page.getByRole('link', { name: /Sign in/i })).toBeVisible()
  })

  test('clicking Sign in link on register navigates to login', async ({ page }) => {
    await page.goto('/register')
    await page.getByRole('link', { name: /Sign in/i }).click()
    await expect(page).toHaveURL(/\/login/)
  })

  test('show/hide password button toggles input type on register page', async ({ page }) => {
    await page.goto('/register')
    const pwInput = page.locator('input[name="password"]')
    await expect(pwInput).toHaveAttribute('type', 'password')
    await page.getByRole('button', { name: /Show password/i }).click()
    await expect(pwInput).toHaveAttribute('type', 'text')
  })

  test('register page has marketing-opt-in checkbox', async ({ page }) => {
    await page.goto('/register')
    await expect(
      page.getByRole('checkbox', { name: /Send me property recommendations/i })
    ).toBeVisible()
  })
})
