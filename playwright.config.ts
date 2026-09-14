import { defineConfig, devices } from '@playwright/test'

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
import 'dotenv/config'

/**
 * Never route local traffic through an HTTP proxy.
 *
 * On machines that export `HTTP_PROXY`/`HTTPS_PROXY` (corporate proxy, CI
 * sandbox, container runtime) Playwright's readiness probe and the browser both
 * send `localhost` requests through it. A transparent proxy rewrites the
 * response and injects its own `Refresh: 0;url=…` redirect, which makes
 * `GET /` → `/en` loop forever — the probe never settles and the run dies with
 * `Timed out waiting 180000ms from config.webServer` before a single test runs.
 *
 * Localhost must always be reached directly, so append it to the no-proxy list
 * rather than clobbering whatever the environment already set.
 */
const NO_PROXY_HOSTS = ['localhost', '127.0.0.1', '::1', '[::1]']
function withLocalhostNoProxy(): string {
  const current = (process.env.NO_PROXY || process.env.no_proxy || '')
    .split(',')
    .map((h) => h.trim())
    .filter(Boolean)
  for (const host of NO_PROXY_HOSTS) {
    if (!current.includes(host)) current.push(host)
  }
  return current.join(',')
}
process.env.NO_PROXY = withLocalhostNoProxy()
process.env.no_proxy = process.env.NO_PROXY

const PORT = process.env.PORT || '3000'
const BASE_URL = process.env.SERVER_URL || `http://localhost:${PORT}`

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './tests/e2e',
  /*
   * The shared test user is seeded once here and removed once at the end.
   * Specs must not seed/delete it themselves — that made them order-dependent.
   */
  globalSetup: './tests/global-setup.ts',
  globalTeardown: './tests/global-teardown.ts',
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /*
   * Run sequentially by default.
   *
   * These tests drive `next dev`, which compiles each route on first request.
   * Parallel workers all request the same cold routes at once, so Turbopack
   * does the same work several times over — which on a modest machine starves
   * the dev server, times navigations out, and can kill it outright. One worker
   * keeps the suite deterministic; override with `PW_WORKERS=n` when the box
   * has headroom (or point `SERVER_URL` at a production build).
   */
  workers: process.env.PW_WORKERS ? Number(process.env.PW_WORKERS) : 1,
  /* Route compiles on a cold dev server are slow; give each test room. */
  timeout: 90_000,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: 'html',
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL for `page.goto('/')`. */
    baseURL: BASE_URL,

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
        channel: 'chromium',
      },
    },
  ],
  webServer: {
    // `npm`, not `pnpm` — this repo ships package-lock.json and CI installs
    // with `npm ci`. Reuse the local server off CI only.
    command: 'npm run dev',
    reuseExistingServer: !process.env.CI,
    // Probe a URL that answers 200 directly. `GET /` issues a 307 to `/en`, and
    // a proxy in the middle turns that redirect into an endless loop.
    url: `${BASE_URL}/en`,
    // First boot compiles the whole Payload admin bundle; 60s is not enough.
    timeout: 180_000,
    stdout: 'pipe',
    stderr: 'pipe',
    // The dev server must also reach localhost directly, not via a proxy.
    env: { NO_PROXY: process.env.NO_PROXY, no_proxy: process.env.no_proxy },
  },
})
