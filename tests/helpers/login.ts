import { expect, type Page } from '@playwright/test'

export interface LoginOptions {
  page: Page
  serverURL?: string
  user: {
    email: string
    password: string
  }
}

/**
 * Wait until React has hydrated the given subtree.
 *
 * The auth form is a controlled component. If we fill/click before hydration
 * finishes, React re-renders from its own (still empty) state and the submit
 * handler is not attached yet — so the first interaction becomes a silent no-op
 * and login never happens. React stamps `__reactFiber$…` / `__reactProps$…`
 * onto nodes it has hydrated, which is a reliable signal that handlers are live.
 *
 * This matters most on a cold dev server: the first `/login` request also
 * compiles the route, so hydration can lag well behind `domcontentloaded`.
 */
export async function waitForHydration(page: Page, selector = 'form'): Promise<void> {
  await page.waitForFunction(
    (sel) => {
      const el = document.querySelector(sel)
      if (!el) return false
      return Object.keys(el).some(
        (k) => k.startsWith('__reactFiber$') || k.startsWith('__reactProps$'),
      )
    },
    selector,
    { timeout: 30_000 },
  )
}

/**
 * Logs the user into the app via the login page.
 *
 * The app fronts Payload's admin with a custom /login page that POSTs to
 * Payload's users REST endpoint, setting the admin session cookie. On success
 * the user is routed to their dashboard (or the admin panel).
 */
export async function login({ page, serverURL, user }: LoginOptions): Promise<void> {
  // Prefer a config-level `baseURL`; fall back to an explicit origin.
  await page.goto(serverURL ? `${serverURL}/login` : '/login')

  const email = page.locator('input[name="email"]')
  const password = page.locator('input[name="password"]')
  await expect(email).toBeVisible()
  await expect(password).toBeVisible()

  // Hydration gate — must happen before touching controlled inputs.
  await waitForHydration(page, 'form')

  await email.fill(user.email)
  await password.fill(user.password)

  // The values must stick. A cleared field means we raced hydration and the
  // controlled component reset itself; fail loudly instead of submitting blanks.
  await expect(email).toHaveValue(user.email)
  await expect(password).toHaveValue(user.password)

  await page.locator('button[type="submit"]').click()

  // Successful login routes to the user dashboard; the admin session cookie is
  // now set so /admin is reachable.
  await page.waitForURL(/\/(dashboard|admin)/, { timeout: 30_000 })
}
