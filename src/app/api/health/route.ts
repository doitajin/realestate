import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { sql } from '@payloadcms/db-postgres'

export const dynamic = 'force-dynamic'

/**
 * Liveness/readiness probe for load balancers and the Dockerfile HEALTHCHECK.
 * Verifies the process is up AND the database answers (`SELECT 1`).
 * Unauthenticated by design — exposes no data, only an up/down signal.
 */
export async function GET() {
  try {
    const payload = await getPayload({ config: await config })
    const drizzle = (payload.db as { drizzle?: { execute: (q: unknown) => Promise<unknown> } })
      .drizzle
    if (!drizzle) throw new Error('drizzle client unavailable')
    await drizzle.execute(sql`SELECT 1`)
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[health] database check failed:', (err as Error)?.message)
    return NextResponse.json({ ok: false }, { status: 503 })
  }
}
