import Redis from 'ioredis'

/**
 * Fixed-window rate limiter with a shared-store option.
 *
 * When `REDIS_URL` is set the counters live in Redis, so the limit is shared
 * across every app instance (F3: the previous in-memory Map was per-process
 * and reset on restart / behind multi-instance deploys). Without Redis the
 * same fixed-window logic runs on a per-process Map — identical behavior to
 * before, suitable for the current single-container deployment.
 *
 * Fail-open on Redis errors: a limiter outage must not take the site down;
 * the IP limit is a mitigation, not an auth boundary.
 */

const WINDOW_MS = 60_000

const memory = new Map<string, { count: number; resetAt: number }>()

let redis: Redis | null = null
let redisFailed = false

function getRedis(): Redis | null {
  if (!process.env.REDIS_URL || redisFailed) return null
  if (redis) return redis
  try {
    redis = new Redis(process.env.REDIS_URL, {
      lazyConnect: false,
      maxRetriesPerRequest: 1,
    })
    redis.on('error', (err) => {
      // Connection drops fall back to in-memory; don't spam beyond first.
      if (!redisFailed) {
        redisFailed = true
        console.error('[rateLimit] Redis unavailable, falling back to in-memory:', err.message)
      }
    })
    return redis
  } catch (err) {
    console.error('[rateLimit] Redis init failed, using in-memory:', (err as Error).message)
    redisFailed = true
    return null
  }
}

export type RateLimitResult = { ok: boolean; retryAfter: number }

/** Consume one hit for `key` (e.g. an IP). Fixed 60s window. */
export async function hitRateLimit(key: string, limit: number): Promise<RateLimitResult> {
  const client = getRedis()

  if (client) {
    try {
      const bucket = Math.floor(Date.now() / WINDOW_MS)
      const redisKey = `rl:${key}:${bucket}`
      const count = await client.incr(redisKey)
      if (count === 1) await client.expire(redisKey, 2)
      return { ok: count <= limit, retryAfter: 0 }
    } catch {
      // fall through to in-memory
    }
  }

  const now = Date.now()
  const rec = memory.get(key)
  if (!rec || rec.resetAt <= now) {
    memory.set(key, { count: 1, resetAt: now + WINDOW_MS })
    return { ok: true, retryAfter: 0 }
  }
  if (rec.count >= limit) {
    return { ok: false, retryAfter: Math.ceil((rec.resetAt - now) / 1000) }
  }
  rec.count += 1
  return { ok: true, retryAfter: 0 }
}
