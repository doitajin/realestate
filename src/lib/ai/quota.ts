import type { Payload } from 'payload'

/**
 * Per-user daily quota for the AI assistant (F1 — cost-abuse mitigation on
 * top of the login requirement and the IP rate limit).
 *
 * Counters live in the `ai-usage` collection, one row per user per UTC day
 * (compound-unique user+day). Role-based limits, override via env:
 * `AI_DAILY_QUOTA` applies to customers when set; staff get 10x the default.
 */

const DEFAULT_CUSTOMER_QUOTA = 50
const DEFAULT_STAFF_QUOTA = 500

export function aiDailyQuota(role?: string | null): number {
  const staff = role === 'super_admin' || role === 'admin' || role === 'agent'
  if (staff) {
    return Number(process.env.AI_DAILY_QUOTA_STAFF || process.env.AI_DAILY_QUOTA || DEFAULT_STAFF_QUOTA)
  }
  return Number(process.env.AI_DAILY_QUOTA || DEFAULT_CUSTOMER_QUOTA)
}

/** UTC YYYY-MM-DD key — the quota window. */
function todayKey(): string {
  return new Date().toISOString().slice(0, 10)
}

/**
 * Count one assistant request against the user's daily quota.
 * Returns `allowed: false` (with the limit) when the user is over budget.
 * Fails open on storage errors — the quota is a cost guard, not a boundary.
 */
export async function consumeAiQuota(
  payload: Payload,
  user: { id: number | string; role?: string | null },
): Promise<{ allowed: boolean; remaining: number; limit: number }> {
  const limit = aiDailyQuota(user.role)
  const day = todayKey()

  try {
    const existing = await payload.find({
      collection: 'ai-usage',
      where: { user: { equals: user.id }, day: { equals: day } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })

    const row = existing.docs[0]
    const count = (row?.count as number | undefined) ?? 0
    if (count >= limit) return { allowed: false, remaining: 0, limit }

    if (row) {
      await payload.update({
        collection: 'ai-usage',
        id: row.id as number,
        data: { count: count + 1 },
        overrideAccess: true,
      })
    } else {
      await payload.create({
        collection: 'ai-usage',
        data: { user: user.id as number, day, count: 1 },
        overrideAccess: true,
      })
    }
    return { allowed: true, remaining: Math.max(0, limit - count - 1), limit }
  } catch (err) {
    console.error('[ai-quota] counter update failed, failing open:', (err as Error)?.message)
    return { allowed: true, remaining: limit, limit }
  }
}
