import { NextResponse } from 'next/server'
import { checkDbHealth } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function GET() {
  const health = await checkDbHealth()
  return NextResponse.json(
    {
      ok: health.ok,
      service: 'oman-property-portal',
      storage: health.storage,
      ...(health.reason ? { reason: health.reason } : {}),
      timestamp: new Date().toISOString(),
    },
    { status: health.ok ? 200 : 503 },
  )
}
