import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { requireRole, unauthorized, forbidden } from '@/lib/routeGuard'

export const POST = async (request: Request) => {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user) return unauthorized()
  if (!requireRole(user, ['agent', 'admin', 'super_admin'])) return forbidden()

  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const { kind, dayOfWeek, startTime, endTime, blockStart, blockEnd, blockReason } = body
  if (!kind || !['recurring', 'blocked'].includes(kind)) {
    return NextResponse.json({ error: 'Kind must be "recurring" or "blocked".' }, { status: 400 })
  }

  const data: Record<string, any> = { kind }
  if (kind === 'recurring') {
    if (!dayOfWeek || !startTime || !endTime) {
      return NextResponse.json(
        { error: 'dayOfWeek, startTime and endTime are required for recurring hours.' },
        { status: 400 },
      )
    }
    data.dayOfWeek = dayOfWeek
    data.startTime = startTime
    data.endTime = endTime
  } else {
    if (!blockStart || !blockEnd) {
      return NextResponse.json(
        { error: 'blockStart and blockEnd are required for blocked time.' },
        { status: 400 },
      )
    }
    data.blockStart = blockStart
    data.blockEnd = blockEnd
    data.blockReason = blockReason ?? 'other'
  }

  try {
    const row = await payload.create({ collection: 'agent-availability', data, user, overrideAccess: false, depth: 0 } as any)
    return NextResponse.json({ id: row.id }, { status: 201 })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? 'Could not save availability.' }, { status: 500 })
  }
}

export const DELETE = async (request: Request) => {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user) return unauthorized()
  if (!requireRole(user, ['agent', 'admin', 'super_admin'])) return forbidden()
  // Keep the collection's deletion policy; ownership does not grant deletion.
  if (user.role !== 'super_admin') return forbidden()

  const id = Number(new URL(request.url).searchParams.get('id'))
  if (!id) return NextResponse.json({ error: 'id is required.' }, { status: 400 })

  try {
    await payload.delete({ collection: 'agent-availability', id, user, overrideAccess: false, depth: 0 })
    return NextResponse.json({ ok: true })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? 'Could not delete availability.' }, { status: 500 })
  }
}
