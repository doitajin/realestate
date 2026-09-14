import { seedTestUser } from './helpers/seedUser'

/**
 * Seed the shared test user once, before any worker starts.
 *
 * Specs used to seed in `beforeAll` and delete in `afterAll`. That made them
 * order-dependent: the admin spec removed the very user the dark-mode spec
 * needed for its login, so the dashboard test only passed when it happened to
 * run first. Seeding centrally removes the coupling entirely.
 */
export default async function globalSetup(): Promise<void> {
  await seedTestUser()
}
