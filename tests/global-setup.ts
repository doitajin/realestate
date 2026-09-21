/**
 * Playwright global setup — provisions the shared E2E admin user.
 *
 * Runs once before the whole suite. The config points `globalSetup` here and
 * `globalTeardown` at `./tests/global-teardown.ts`; the specs must not create or
 * delete the user themselves (that made earlier suites order-dependent).
 *
 * The test user is an `admin` with a known MFA secret so the MFA spec can
 * compute the expected TOTP. We (re)provision on every run so a crashed
 * teardown can never leave the suite without its fixture.
 *
 * Note: this writes one row to the database the app points at (via DATABASE_URL)
 * and removes it again in teardown.
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { TEST_USER, TEST_MFA_SECRET } from './e2e/helpers/test-user'

export async function globalSetup(): Promise<void> {
  const payload = await getPayload({ config: await config })

  const existing = await payload.find({
    collection: 'users',
    where: { email: { equals: TEST_USER.email } },
    limit: 1,
    overrideAccess: true,
    depth: 0,
  })

  const data = {
    password: TEST_USER.password,
    name: TEST_USER.name,
    role: 'admin' as const,
    status: 'active' as const,
    emailVerified: true,
    mfaSecret: TEST_MFA_SECRET,
  }

  if (existing.totalDocs > 0) {
    await payload.update({ collection: 'users', id: existing.docs[0].id, data, overrideAccess: true })
  } else {
    await payload.create({ collection: 'users', data: { email: TEST_USER.email, ...data }, overrideAccess: true })
  }

  await payload.destroy()
  // Force exit: `getPayload` leaves background handles (jobs queue, email
  // transport) open, which would otherwise keep Playwright's setup process alive.
  process.exit(0)
}
