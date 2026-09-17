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
  const denied = guardPermission(user, 'follow-ups')
  if (denied) return denied

  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const { title, priority, dueDate, dueTime, notes, lead, type } = body
  if (!title || !dueDate) {
    return NextResponse.json({ error: 'Title and due date are required.' }, { status: 400 })
  }
  const allowedPriority = ['low', 'normal', 'high', 'urgent']
  if (priority && !allowedPriority.includes(priority)) {
    return NextResponse.json({ error: 'Invalid priority.' }, { status: 400 })
  }
  const allowedType = ['call', 'email', 'whatsapp', 'visit', 'other']
  if (type && !allowedType.includes(type)) {
    return NextResponse.json({ error: 'Invalid type.' }, { status: 400 })
  }

  try {
    if (lead) {
      const result = await payload.find({
        collection: 'enquiries',
        where: { and: [
          { id: { equals: Number(lead) } },
          ...(user.role === 'agent' ? [{ assignedAgent: { equals: user.id } }] : []),
        ] },
        limit: 1,
        depth: 0,
        user,
        overrideAccess: false,
      })
      if (!result.docs.length) return forbidden()
    }
    const fu = await payload.create({
      collection: 'follow-ups',
      data: {
        lead: lead ? Number(lead) : undefined,
        title,
        priority: priority ?? 'normal',
        dueDate,
        dueTime: dueTime || undefined,
        notes: notes || undefined,
        type: type ?? 'call',
      },
      user,
      overrideAccess: false,
      depth: 0,
    } as any)
    return NextResponse.json({ id: fu.id }, { status: 201 })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? 'Could not create follow-up.' }, { status: 500 })
  }
}

export const PATCH = async (request: Request) => {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user) return unauthorized()
  if (!requireRole(user, ['agent', 'admin', 'super_admin'])) return forbidden()
  const denied = guardPermission(user, 'follow-ups')
  if (denied) return denied

  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const id = Number(body?.id)
  const status = body?.status
  if (!id) return NextResponse.json({ error: 'Follow-up id is required.' }, { status: 400 })
  if (!status) return NextResponse.json({ error: 'Status is required.' }, { status: 400 })

  const allowed = ['pending', 'in_progress', 'completed', 'cancelled', 'overdue']
  if (!allowed.includes(status)) return NextResponse.json({ error: 'Invalid status.' }, { status: 400 })

  try {
    const updated = await payload.update({
      collection: 'follow-ups',
      id,
      data: { status },
      user,
      overrideAccess: false,
      depth: 0,
    })
    return NextResponse.json({ id: updated.id, status: updated.status })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? 'Could not update follow-up.' }, { status: 500 })
  }
}
