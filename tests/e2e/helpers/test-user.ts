/**
 * Shared credentials for the Playwright E2E suite.
 *
 * The same values are used by `tests/global-setup.ts` (to (re)provision the
 * user, including its MFA secret) and by the specs themselves (to log in and to
 * compute the expected TOTP). Keep them in one place so they never drift.
 *
 * The user is created/updated by the global setup and hard-deleted by the global
 * teardown, so these are test-only fixtures — not real accounts.
 */
export const TEST_USER = {
  email: 'e2e-test-admin@realestate.test',
  password: 'E2eTest!Pass#2026',
  name: 'E2E Test Admin',
}

/** Base32 TOTP secret (RFC 6238) seeded onto the test user for MFA specs. */
export const TEST_MFA_SECRET = 'JBSWY3DPEHPK3PXP'
