/**
 * Playwright global teardown — removes the shared E2E admin user.
 *
 * Counterpart to `./tests/global-setup.ts`. Deletes the test user by its stable
 * email (no cross-process state needed).
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { TEST_USER } from './e2e/helpers/test-user'

export async function globalTeardown(): Promise<void> {
  const payload = await getPayload({ config: await config })

  const existing = await payload.find({
    collection: 'users',
    where: { email: { equals: TEST_USER.email } },
    limit: 1,
    overrideAccess: true,
    depth: 0,
  })

  if (existing.totalDocs > 0) {
    await payload.delete({ collection: 'users', id: existing.docs[0].id, overrideAccess: true })
  }

  await payload.destroy()
}
