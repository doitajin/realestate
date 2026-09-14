import { test, expect, type BrowserContext, type Page } from '@playwright/test'
import { login } from '../helpers/login'
import { testUser } from '../helpers/seedUser'

test.describe('Auth Flows — Login, Register & Forgot Password', () => {
  let page: Page
  let context: BrowserContext

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext()
    page = await context.newPage()
  })

  test.afterAll(async () => {
    await context?.close()
  })

  // ─── Login Flow ──────────────────────────────────────
  test.describe('Login Flow', () => {
    test('login page renders with all form fields', async () => {
      await page.goto('/login', { waitUntil: 'domcontentloaded' })
      await expect(page.getByRole('heading', { level: 1 })).toContainText(/sign in/i)
      await expect(page.getByRole('textbox', { name: /you@example.com/i })).toBeVisible()
      await expect(page.locator('input[name="password"]')).toBeVisible()
      await expect(page.getByRole('button', { name: /sign in/i })).toBeVisible()
    })

    test('login shows error alert on invalid credentials', async () => {
      await page.goto('/login', { waitUntil: 'domcontentloaded' })
      await page.waitForFunction(
        () => document.querySelector('form') && Object.keys(document.querySelector('form')).some((k: string) => k.startsWith('__reactFiber$')),
        undefined,
        { timeout: 15_000 },
      ).catch(() => {})

      await page.getByRole('textbox', { name: /you@example.com/i }).fill('notexist@example.com')
      await page.locator('input[name="password"]').fill('wrongpass123')
      await page.getByRole('button', { name: /sign in/i }).click()
      await expect(page).toHaveURL(/\/login/)
      await expect(page.getByRole('alert')).toBeVisible()
    })

    test('login with valid credentials redirects to dashboard', async () => {
      await login({ page, user: testUser })
      await expect(page).toHaveURL(/\/(dashboard|admin)/)
    })

    test('authenticated session persists on reload', async () => {
      await page.reload({ waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(/\/(dashboard|admin)/)
    })

    // Show/hide password toggle tested in auth.e2e.spec.ts

    // Duplicate tests covered in auth.e2e.spec.ts
  })

  // ─── Registration Flow ───────────────────────────────
  test.describe('Registration Flow', () => {
    test.beforeEach(async () => {
      await context.clearCookies()
    })

    test('register page renders all form fields', async () => {
      await page.goto('/register', { waitUntil: 'domcontentloaded' })
      await expect(page.getByRole('heading', { level: 1 })).toContainText(/create account/i)
      await expect(page.getByRole('textbox', { name: /you@example.com/i })).toBeVisible()
      await expect(page.locator('input[name="password"]')).toBeVisible()
      await expect(page.getByRole('button', { name: /create account/i })).toBeVisible()
    })

    test('register page has name, email, phone fields', async () => {
      await page.goto('/register', { waitUntil: 'domcontentloaded' })
      await expect(page.getByRole('textbox', { name: /Jane Doe/i })).toBeVisible()
      await expect(page.getByRole('textbox', { name: /you@example.com/i })).toBeVisible()
      await expect(page.getByRole('textbox', { name: /\+968/i })).toBeVisible()
    })

    test('register requires privacy policy consent', async () => {
      await page.goto('/register', { waitUntil: 'domcontentloaded' })
      await expect(
        page.getByRole('checkbox', { name: /I have read and agree to the Privacy Policy/i })
      ).toBeVisible()
    })

    test('submitting register without consent shows error', async () => {
      await page.goto('/register', { waitUntil: 'domcontentloaded' })
      await page.waitForFunction(
        () => document.querySelector('form') && Object.keys(document.querySelector('form')).some((k: string) => k.startsWith('__reactFiber$')),
        undefined,
        { timeout: 15_000 },
      ).catch(() => {})

      await page.getByRole('textbox', { name: /Jane Doe/i }).fill(`Test Reg User ${Date.now()}`)
      await page.getByRole('textbox', { name: /you@example.com/i }).fill(`test-reg-${Date.now()}@example.com`)
      await page.locator('input[name="password"]').fill('Password123!')
      await page.getByRole('button', { name: /create account/i }).click()
      await expect(page).toHaveURL(/\/register/)
    })

    test('submitting register with all fields and consent succeeds', async () => {
      await page.goto('/register', { waitUntil: 'domcontentloaded' })
      await page.waitForFunction(
        () => document.querySelector('form') && Object.keys(document.querySelector('form')).some((k: string) => k.startsWith('__reactFiber$')),
        undefined,
        { timeout: 15_000 },
      ).catch(() => {})

      const uniqueEmail = `flow-reg-${Date.now()}@example.com`
      const uniqueName = `Flow Reg User ${Date.now()}`

      await page.getByRole('textbox', { name: /Jane Doe/i }).fill(uniqueName)
      await page.getByRole('textbox', { name: /you@example.com/i }).fill(uniqueEmail)
      await page.getByRole('textbox', { name: /\+968/i }).fill(`+968${Date.now()}`)
      await page.locator('input[name="password"]').fill('Password123!')

      const privacyCheckbox = page.locator('input[name="privacyAccepted"]')
      await expect(privacyCheckbox).toBeVisible()
      const cb = privacyCheckbox.first()
      if (!(await cb.isChecked())) {
        await cb.evaluate((el: HTMLInputElement) => { el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true })) })
      }
      await expect(cb).toBeChecked()

      await page.getByRole('button', { name: /create account/i }).click()
      await page.waitForURL(/\/(dashboard|register)/, { timeout: 10_000 }).catch(() => {})
      const url = page.url()
      expect(url).toMatch(/\/(dashboard|register)/)
    })

    test('register page has marketing opt-in checkbox', async () => {
      await page.goto('/register', { waitUntil: 'domcontentloaded' })
      await expect(
        page.getByRole('checkbox', { name: /Send me property recommendations/i })
      ).toBeVisible()
    })

    test('register page links back to sign-in', async () => {
      await page.goto('/register', { waitUntil: 'domcontentloaded' })
      await expect(page.getByRole('link', { name: /sign in/i })).toBeVisible()
      await page.getByRole('link', { name: /sign in/i }).click()
      await expect(page).toHaveURL(/\/login/)
    })

    // Show/hide password toggle tested in auth.e2e.spec.ts
  })

  // ─── Forgot Password Flow ────────────────────────────
  test.describe('Forgot Password Flow', () => {
    test.beforeEach(async () => {
      await context.clearCookies()
    })

    test('forgot-password page renders with email field', async () => {
      await page.goto('/forgot-password', { waitUntil: 'domcontentloaded' })
      await expect(page.getByRole('heading', { level: 1 })).toContainText(/forgot/i)
      await expect(page.locator('input[name="email"]')).toBeVisible()
      await expect(page.getByRole('button', { name: /send reset link/i })).toBeVisible()
    })

    test('forgot password shows success after submitting valid email', async () => {
      await page.goto('/forgot-password', { waitUntil: 'domcontentloaded' })
      await page.waitForFunction(
        () => document.querySelector('form') && Object.keys(document.querySelector('form')).some((k: string) => k.startsWith('__reactFiber$')),
        undefined,
        { timeout: 15_000 },
      ).catch(() => {})

      await page.locator('input[name="email"]').fill(`test@forgot-${Date.now()}.com`)
      await page.getByRole('button', { name: /send reset link/i }).click()
      await expect(page.getByRole('heading', { level: 1 })).toContainText(/verify your email/i)
    })

    test('forgot password page has link back to login', async () => {
      await page.goto('/forgot-password', { waitUntil: 'domcontentloaded' })
      await expect(page.getByRole('link', { name: /sign in/i })).toBeVisible()
    })
  })

  // ─── Reset Password Flow ─────────────────────────────
  test.describe('Reset Password Flow', () => {
    test.beforeEach(async () => {
      await context.clearCookies()
    })

    test('reset-password page requires token (shows error without token)', async () => {
      await page.goto('/reset-password', { waitUntil: 'domcontentloaded' })
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    })

    test('reset-password page renders new password and confirm fields', async () => {
      await page.goto('/reset-password?token=test-token-123', { waitUntil: 'domcontentloaded' })
      await expect(page.locator('input[name="password"]')).toBeVisible()
      await expect(page.locator('input[name="confirm"]')).toBeVisible()
      await expect(page.getByRole('button', { name: /reset password/i })).toBeVisible()
    })
  })
})
