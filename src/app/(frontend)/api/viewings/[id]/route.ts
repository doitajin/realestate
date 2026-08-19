import { authenticate } from '../../../../../lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { requireRole, unauthorized, forbidden } from '@/lib/routeGuard'

const notifyCustomer = async (payload: any, customerId: number | null, title: string, message: string, link?: string) => {
  if (!customerId) return
  await payload.create({
    collection: 'notifications',
    data: { user: customerId, title, message, type: 'viewing', link },
    overrideAccess: true,
  })
}

export const POST = async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user) return unauthorized()

  const { id } = await params
  const viewingId = Number(id)
  if (!viewingId) return NextResponse.json({ error: 'Invalid viewing id.' }, { status: 400 })

  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }
  const { action, date, time } = body

  const viewing = await payload
    .findByID({ collection: 'viewing-requests', id: viewingId, depth: 1, overrideAccess: true })
    .catch(() => null)
  if (!viewing) return NextResponse.json({ error: 'Viewing not found.' }, { status: 404 })

  // Agents manage their own viewings; customers may only cancel their own.
  if (user.role === 'agent') {
    const prop: any = viewing.property ?? {}
    const agentId = String(
      (viewing.assignedAgent as any)?.id ?? viewing.assignedAgent ?? prop?.assignedAgent?.id ?? '',
    )
    if (agentId !== String(user.id)) {
      return NextResponse.json({ error: 'You can only manage your own viewings.' }, { status: 403 })
    }
  } else if (user.role === 'customer') {
    const rawCust = viewing.customer as any
    const custId = Number(rawCust?.id ?? rawCust)
    if (custId && custId !== Number(user.id)) {
      return NextResponse.json({ error: 'Not your viewing.' }, { status: 403 })
    }
    if (action !== 'cancel' && action !== 'reschedule') {
      return NextResponse.json(
        { error: 'Customers can only cancel or request a reschedule.' },
        { status: 403 },
      )
    }
  } else if (!requireRole(user, ['admin', 'super_admin'])) {
    return forbidden()
  }

  const allowedActions = ['confirm', 'reschedule', 'cancel', 'complete', 'no_show']
  if (!allowedActions.includes(action)) {
    return NextResponse.json({ error: 'Unknown action.' }, { status: 400 })
  }

  const propertyId = Number((viewing.property as any)?.id ?? viewing.property)
  const customerId = viewing.customer ? Number((viewing.customer as any)?.id ?? viewing.customer) : null

  let data: any = {}
  if (action === 'confirm') {
    data.status = 'confirmed'
  } else if (action === 'cancel') {
    data.status = 'cancelled'
  } else if (action === 'complete') {
    data.status = 'completed'
  } else if (action === 'no_show') {
    data.status = 'no_show'
  } else if (action === 'reschedule') {
    if (!date) return NextResponse.json({ error: 'New date is required.' }, { status: 400 })
    const requestedDate = new Date(`${date}T${time || '10:00'}:00`)
    if (Number.isNaN(requestedDate.getTime())) {
      return NextResponse.json({ error: 'Invalid date.' }, { status: 400 })
    }
    if (requestedDate.getTime() <= Date.now()) {
      return NextResponse.json({ error: 'Viewing date must be in the future.' }, { status: 400 })
    }
    if (propertyId) {
      const startOfDay = new Date(requestedDate)
      startOfDay.setHours(0, 0, 0, 0)
      const endOfDay = new Date(startOfDay)
      endOfDay.setDate(endOfDay.getDate() + 1)
      const existing = await payload.find({
        collection: 'viewing-requests',
        where: {
          and: [
            { property: { equals: propertyId } },
            { id: { not_equals: viewingId } },
            { requestedDate: { greater_than_equal: startOfDay.toISOString() } },
            { requestedDate: { less_than: endOfDay.toISOString() } },
            { status: { not_in: ['cancelled', 'completed', 'no_show'] } },
          ],
        },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
      if (existing.totalDocs > 0) {
        return NextResponse.json(
          { error: 'Another viewing for this property is already booked on this date.' },
          { status: 409 },
        )
      }
    }
    data = { status: 'rescheduled', requestedDate: requestedDate.toISOString() }
  }

  try {
    const updated = await payload.update({
      collection: 'viewing-requests',
      id: viewingId,
      data,
      overrideAccess: true,
      user,
    })

    const labels: Record<string, string> = {
      confirmed: 'confirmed',
      rescheduled: 'rescheduled',
      cancelled: 'cancelled',
      completed: 'marked complete',
      no_show: 'marked no-show',
    }
    await notifyCustomer(
      payload,
      customerId,
      'Viewing update',
      `Your viewing request has been ${labels[action]}.`,
      '/dashboard/customer',
    )
    return NextResponse.json({ id: updated.id, status: updated.status })
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? 'Could not update viewing.' },
      { status: 500 },
    )
  }
}