import { NextRequest, NextResponse } from 'next/server'
import type { User } from 'payload'
import { getAIStatus } from '@/lib/ai/config'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * Read-only AI status (docs §14). Super-admin only. Returns the status,
 * provider, model, and source — never the API key.
 */
export async function GET(req: NextRequest) {
  const { getPayload } = await import('payload')
  const config = (await import('@/payload.config')).default
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers: req.headers })
  if (!user || (user as User).role !== 'super_admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const status = await getAIStatus()
  return NextResponse.json(status)
}
