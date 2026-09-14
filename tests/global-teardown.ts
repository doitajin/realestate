import { cleanupTestUser } from './helpers/seedUser'

/**
 * Remove the shared test user once, after all workers finish.
 * Pairs with `global-setup.ts`.
 */
export default async function globalTeardown(): Promise<void> {
  await cleanupTestUser()
}
