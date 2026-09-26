/**
 * Resolve the Postgres pool size for the app process.
 *
 * Why this is not just `process.env.DB_POOL_MAX || 20`: the production database
 * is a managed Aiven instance with **`max_connections = 20`**, a global cap that
 * also reserves slots for non-superuser roles and is shared with Aiven's own
 * management/backup backends. A single app process configured for 20 therefore
 * claims the entire instance, and the *first* application to ask for a
 * connection it cannot get fails — which surfaces as an opaque 500 on whatever
 * endpoint happened to be serving (observed: `GET /api/reviews`).
 *
 * Pool sizing is a *per-process* budget, so the correct number depends on how
 * many app instances share the database. `DB_POOL_TOTAL_CONNECTIONS` states the
 * instance cap explicitly and `DB_INSTANCE_COUNT` states how many app processes
 * will draw from it; the pool is the shared remainder. An explicit
 * `DB_POOL_MAX` still wins, so a deployment can override without a code change.
 *
 * The default (no env at all) is deliberately conservative: 8 connections is
 * enough for the connection-per-request `payload.find` fan-out this app does,
 * and leaves the tiny Aiven instance room for psql, migrations and monitoring.
 */

/** Fallback when neither `DB_POOL_MAX` nor the shared-budget vars are set. */
export const DEFAULT_POOL_MAX = 8

/** Connections the app leaves alone: superuser reserve, admin, migrations, monitoring. */
export const RESERVED_CONNECTIONS = 4

function positiveInt(value: string | undefined): number | null {
  if (value === undefined || value.trim() === '') return null
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null
}

/** The shape actually read from the environment — deliberately looser than
 *  `NodeJS.ProcessEnv` (whose `NODE_ENV` is required in this project), so tests
 *  can pass a plain object of just the pooling vars. */
export type PoolEnv = Record<string, string | undefined>

export function resolvePoolMax(env: PoolEnv = process.env): number {
  const explicit = positiveInt(env.DB_POOL_MAX)
  if (explicit !== null) return explicit

  const total = positiveInt(env.DB_POOL_TOTAL_CONNECTIONS)
  const instances = positiveInt(env.DB_INSTANCE_COUNT)
  if (total !== null) {
    // Clamp so a typo cannot divide by zero, and never exceed the instance cap.
    const share = Math.floor((total - RESERVED_CONNECTIONS) / (instances ?? 1))
    return Math.min(total, Math.max(1, share))
  }

  return DEFAULT_POOL_MAX
}
