import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { requireRole, unauthorized, forbidden } from '@/lib/routeGuard'
import { VIEWING_STATUS_TRANSITIONS } from '@/lib/dashboard'
import { tBoth } from '@/i18n'
import { notifyUser, type LocalizedText } from '@/lib/notify'
import { localizedValue } from '@/lib/savedSearch'

const notifyCustomer = async (
  payload: any,
  customerId: number | null,
  title: LocalizedText,
  message: LocalizedText,
  customer?: { email?: unknown; phone?: unknown } | null,
  link?: string,
  template?: { key: string; data: Record<string, unknown> },
) => {
  if (!customerId) return
  await notifyUser({
    payload,
    userId: customerId,
    title,
    message,
    type: 'viewing',
    link: link ?? '/dashboard/customer',
    email: customer?.email as string | Record<string, string> | null | undefined,
    phone: customer?.phone as string | Record<string, string> | null | undefined,
    templateKey: template?.key,
    templateData: template?.data,
  })
}

const notifyAgent = async (
  payload: any,
  agentId: number | string | null,
  title: LocalizedText,
  message: LocalizedText,
  agent?: { email?: unknown; phone?: unknown } | null,
  template?: { key: string; data: Record<string, unknown> },
) => {
  if (!agentId) return
  await notifyUser({
    payload,
    userId: Number(agentId),
    title,
    message,
    type: 'viewing',
    link: '/dashboard/agent',
    email: agent?.email as string | Record<string, string> | null | undefined,
    phone: agent?.phone as string | Record<string, string> | null | undefined,
    templateKey: template?.key,
    templateData: template?.data,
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

  const currentStatus = viewing.status as string
  const statusMap: Record<string, string> = {
    confirm: 'confirmed',
    cancel: 'cancelled',
    complete: 'completed',
    no_show: 'no_show',
    reschedule: 'rescheduled',
  }
  const targetStatus = statusMap[action]
  if (currentStatus !== targetStatus && !VIEWING_STATUS_TRANSITIONS[currentStatus]?.includes(targetStatus)) {
    return NextResponse.json(
      { error: `Cannot move viewing from "${currentStatus}" to "${targetStatus}".` },
      { status: 422 },
    )
  }

  let data: any = {}
  // The route resolves the agent via the property when `assignedAgent` is unset,
  // but the collection update rule matches on `assignedAgent` itself. Stamp it
  // so access control and the UI agree on who owns this viewing.
  if (user.role === 'agent' && !viewing.assignedAgent) data.assignedAgent = user.id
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
      overrideAccess: false,
      user,
    })

    const labels: Record<string, string> = {
      confirmed: 'confirmed',
      rescheduled: 'rescheduled',
      cancelled: 'cancelled',
      completed: 'marked complete',
      no_show: 'marked no-show',
    }
    const customerObj = viewing.customer as any
    await notifyCustomer(
      payload,
      customerId,
      tBoth('notification.viewingStatusTitle'),
      // Fallback body only: the `viewing_status_updated` template is enabled and
      // replaces this text, so it is deliberately left en-only rather than
      // carrying a half-translated Arabic variant.
      `Your viewing request has been ${labels[action]}.`,
      customerObj && typeof customerObj === 'object' ? customerObj : null,
      '/dashboard/customer',
      {
        key: 'viewing_status_updated',
        data: {
          propertyTitle: localizedValue((viewing.property as any)?.title) ?? '',
          status: labels[action] ?? action,
        },
      },
    )

    // When the customer cancels or reschedules, tell the assigned agent too.
    if (user.role === 'customer' && (action === 'cancel' || action === 'reschedule')) {
      const rawAgent =
        (viewing.assignedAgent as any)?.id ??
        viewing.assignedAgent ??
        (viewing.property as any)?.assignedAgent?.id
      const agentObj = viewing.assignedAgent as any
      const titleKey =
        action === 'cancel'
          ? 'notification.agentViewingCancelledTitle'
          : 'notification.agentViewingRescheduledTitle'
      const bodyKey =
        action === 'cancel'
          ? 'notification.agentViewingCancelledBody'
          : 'notification.agentViewingRescheduledBody'
      await notifyAgent(
        payload,
        rawAgent ?? null,
        tBoth(titleKey),
        tBoth(bodyKey),
        agentObj && typeof agentObj === 'object' ? agentObj : null,
        {
          key: action === 'cancel' ? 'viewing_agent_cancelled' : 'viewing_agent_rescheduled',
          data: {
            customerName: localizedValue((viewing.customer as any)?.name) ?? '',
            propertyTitle: localizedValue((viewing.property as any)?.title) ?? '',
          },
        },
      )
    }

    return NextResponse.json({ id: updated.id, status: updated.status })
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? 'Could not update viewing.' },
      { status: 500 },
    )
  }
}