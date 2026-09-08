import { getPayload } from 'payload'
import config from '@/payload.config'
import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { clientIp, recordConsent, type ConsentPurpose } from '@/lib/consent'

const ALLOWED: ConsentPurpose[] = [
  'essential',
  'marketing',
  'data_sharing',
  'ai_processing',
  'analytics',
]

/**
 * Records a consent decision from a form that has no other persistence point
 * (contact form, cookie banner, preference centre).
 *
 * Body: { email?, purposes: { <purpose>: boolean }, source: string }
 */
export const POST = async (request: Request) => {
  const payload = await getPayload({ config: await config })
  const h = await headers()

  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const purposes: Partial<Record<ConsentPurpose, boolean>> = {}
  for (const purpose of ALLOWED) {
    if (typeof body?.purposes?.[purpose] === 'boolean') {
      purposes[purpose] = body.purposes[purpose]
    }
  }

  if (Object.keys(purposes).length === 0) {
    return NextResponse.json({ error: 'No consent purposes supplied.' }, { status: 400 })
  }

  await recordConsent(payload, {
    email: typeof body.email === 'string' ? body.email : undefined,
    purposes,
    source: typeof body.source === 'string' ? body.source.slice(0, 80) : 'unknown',
    ipAddress: clientIp(h),
    userAgent: h.get('user-agent') ?? undefined,
  })

  return NextResponse.json({ ok: true }, { status: 201 })
}
