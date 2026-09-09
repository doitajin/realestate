import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { requireRole, unauthorized, forbidden, guardPermission } from '@/lib/routeGuard'

export const POST = async (request: Request) => {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user) return unauthorized()
  if (!requireRole(user, ['agent', 'admin', 'super_admin'])) return forbidden()
  const denied = guardPermission(user, 'lead-activities')
  if (denied) return denied

  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const { lead, type, summary, notes, outcome, durationMinutes, nextAction } = body
  if (!lead || !type || !summary) {
    return NextResponse.json(
      { error: 'Lead, type and summary are required.' },
      { status: 400 },
    )
  }

  const allowedTypes = [
    'call',
    'whatsapp',
    'email',
    'meeting',
    'note',
    'viewing',
    'follow_up',
    'status_change',
  ]
  if (!allowedTypes.includes(type)) {
    return NextResponse.json({ error: 'Invalid activity type.' }, { status: 400 })
  }

  // Agents may only log activities against leads assigned to them. This check is
  // load-bearing: Payload's local API defaults to `overrideAccess: true`, and a
  // `create` access function that returns a WHERE query is treated as truthy by
  // executeAccess, so collection-level create access cannot scope by owner.
  if (user.role === 'agent') {
    const owned = await payload
      .find({
        collection: 'enquiries',
        where: {
          and: [{ id: { equals: Number(lead) } }, { assignedAgent: { equals: user.id } }],
        },
        limit: 1,
        depth: 0,
        user,
        overrideAccess: false,
      })
      .catch(() => ({ totalDocs: 0 }))
    if (!owned.totalDocs) {
      return NextResponse.json(
        { error: 'Lead not found or not assigned to you.' },
        { status: 404 },
      )
    }
  }

  try {
    const activity = await payload.create({
      collection: 'lead-activities',
      data: {
        lead: Number(lead),
        type,
        summary,
        notes: notes ?? '',
        outcome: outcome ?? undefined,
        durationMinutes: durationMinutes ? Number(durationMinutes) : undefined,
        nextAction: nextAction || undefined,
      },
      user,
      overrideAccess: false,
      depth: 0,
    } as any)
    return NextResponse.json({ id: activity.id }, { status: 201 })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? 'Could not create activity.' }, { status: 500 })
  }
}
