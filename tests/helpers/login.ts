import type { Page } from '@playwright/test'

export interface LoginOptions {
  page: Page
  serverURL?: string
  user: {
    email: string
    password: string
  }
}

/**
 * Logs the user into the admin panel via the login page.
 */
export async function login({
  page,
  serverURL = 'http://localhost:3000',
  user,
}: LoginOptions): Promise<void> {
  // The app fronts Payload's admin with a custom /login page that POSTs to
  // Payload's users REST endpoint, setting the admin session cookie.
  await page.goto(`${serverURL}/login`)

  await page.fill('input[name="email"]', user.email)
  await page.fill('input[name="password"]', user.password)
  await page.click('button[type="submit"]')

  // Successful login routes to the user dashboard; the admin session cookie is
  // now set so /admin is reachable.
  await page.waitForURL(/\/(dashboard|admin)/)
}
