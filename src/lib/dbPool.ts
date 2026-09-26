/**
 * Resolve the Postgres pool size for the app process.
 *
 * The production database is a managed Aiven instance with
 * **`max_connections = 20`**, and only part of that is available to the app.
 * Measured on the live instance (2026-09-26):
 *
 *   max_connections ................. 20
 *   superuser_reserved_connections ..  3   (reserved for SUPERUSER roles; the app's
 *                                           `avnadmin` cannot take these — a request
 *                                           for one fails with SQLSTATE 53300)
 *   platform client backends ........  1   (`management-agent`; Aiven holds one
 *                                           client slot for its own control plane)
 *   ------------------------------------
 *   usable by the app ............... 16   ← for ALL replicas combined
 *
 * ## Only `client backend` rows count
 *
 * `pg_stat_activity` lists ~11 rows on this instance, but 7 of them are
 * **background processes** — `checkpointer`, `background writer`, `walwriter`,
 * `io worker`, `archiver`, `autovacuum launcher`, `logical replication launcher`,
 * the TimescaleDB launcher and `pg_cron launcher`. Those are part of the postmaster
 * and do **not** occupy `max_connections` slots. Counting them (13 instead of 1)
 * understates the budget by a wide margin. **Filter `backend_type = 'client backend'`.**
 *
 * ## Two distinct errors come out of over-committing
 *
 * Both are SQLSTATE **53300** and both mean "the DB refused the connection", not
 * "the pool was busy" — that is why they break a query outright and surface as an
 * opaque 500 on whichever endpoint was serving (observed: `/api/reviews`, and the
 * `property-detail` cache-tag revalidation this was finally traced from):
 *
 *   `sorry, too many clients already`
 *     → the full `max_connections` ceiling was hit.
 *   `remaining connection slots are reserved for roles with the SUPERUSER attribute`
 *     → the ceiling minus `superuser_reserved_connections` was hit: the count is only
 *       17, and the remaining 3 are withheld from a non-superuser login.
 *
 * ## Sizing
 *
 * Pool sizing is a *per-process* budget, so the correct number depends on how many
 * app instances share the database. `DB_POOL_TOTAL_CONNECTIONS` states the instance
 * cap explicitly and `DB_INSTANCE_COUNT` states how many app processes will draw
 * from it; the pool is the shared remainder. An explicit `DB_POOL_MAX` still wins, so
 * a deployment can override without a code change.
 *
 * The default (no env at all) is deliberately conservative — 8, half the usable 16 —
 * because a single process only needs enough for the `payload.find` fan-out this app
 * does, and leaving headroom absorbs a second process before `DB_INSTANCE_COUNT` is
 * set. It is *safe for one instance*, not *all of it*.
 * `scripts/verify-db-pool-budget.ts` re-derives the budget from the live server.
 */

/** Fallback when neither `DB_POOL_MAX` nor the shared-budget vars are set.
 *  Conservative half of the measured usable budget (16). */
export const DEFAULT_POOL_MAX = 8

/**
 * Slots the app must never count as its own, per instance:
 *   3 = `superuser_reserved_connections` — a non-superuser role cannot take these.
 *   1 = Aiven's `management-agent` client backend (platform control plane).
 * Measured, not guessed. `scripts/verify-db-pool-budget.ts` re-derives both from the
 * live instance, counting **only** `client backend` rows, so this constant cannot
 * silently drift if Aiven re-tunes the instance.
 */
export const RESERVED_CONNECTIONS = 4

/** The `max_connections` this app is deployed against, used as a sanity bound.
 *  The live value is asserted by `verify-db-pool-budget.ts`. */
export const ASSUMED_INSTANCE_MAX = 20

/** The budget the constants above were measured from: 20 − 4 = 16. */
export const ASSUMED_USABLE_CONNECTIONS = ASSUMED_INSTANCE_MAX - RESERVED_CONNECTIONS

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
    // Never let a typo divide by zero, and never hand out more than the instance has.
    const share = Math.floor((total - RESERVED_CONNECTIONS) / (instances ?? 1))
    return Math.min(total, Math.max(1, share))
  }

  // No cap stated: assume a single process against the measured instance.
  return DEFAULT_POOL_MAX
}
