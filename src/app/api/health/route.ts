import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { getActiveDbDialect } from '@/lib/dbAdapter'

export const dynamic = 'force-dynamic'

/**
 * Liveness/readiness probe compatible with both PostgreSQL and SQLite adapters.
 * Unauthenticated by design — exposes no user or listing data.
 */
export async function GET() {
  try {
    const payload = await getPayload({ config: await config })
    const drizzle = (payload.db as { drizzle?: { execute?: (q: unknown) => Promise<unknown>; run?: (q: unknown) => Promise<unknown> } }).drizzle
    if (!drizzle) throw new Error('drizzle client unavailable')
    await payload.find({
      collection: 'locations',
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    return NextResponse.json({
      ok: true,
      dialect: getActiveDbDialect(),
      timestamp: new Date().toISOString(),
    })
  } catch (err) {
    console.error('[health] database check failed:', (err as Error)?.message)
    return NextResponse.json({ ok: false }, { status: 503 })
  }
}
