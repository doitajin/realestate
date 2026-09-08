import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { requireRole, unauthorized, forbidden } from '@/lib/routeGuard'
import { notifyUser } from '@/lib/notify'
import { localizedValue } from '@/lib/savedSearch'

const notifyCustomer = async (
  payload: any,
  customerId: number | null,
  title: string,
  message: string | { en: string; ar: string },
  customer?: { email?: unknown; phone?: unknown } | null,
  template?: { key: string; data: Record<string, unknown> },
) => {
  if (!customerId) return
  await notifyUser({
    payload,
    userId: customerId,
    title,
    message,
    type: 'viewing',
    link: '/dashboard/customer',
    email: customer?.email as string | Record<string, string> | null | undefined,
    phone: customer?.phone as string | Record<string, string> | null | undefined,
    templateKey: template?.key,
    templateData: template?.data,
  })
}

export const POST = async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user) return unauthorized()
  if (!requireRole(user, ['agent', 'admin', 'super_admin'])) return forbidden()

  const { id } = await params
  const viewingId = Number(id)
  if (!viewingId) return NextResponse.json({ error: 'Invalid viewing id.' }, { status: 400 })

  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }
  const { action, customerFeedback, interestLevel, nextAction } = body

  // Fetch with overrideAccess so we can enforce ownership ourselves.
  const viewing = await payload
    .findByID({ collection: 'viewing-requests', id: viewingId, depth: 1, overrideAccess: true })
    .catch(() => null)
  if (!viewing) return NextResponse.json({ error: 'Viewing not found.' }, { status: 404 })

  // Agents may only manage viewings assigned to them.
  const assignedId = Number(
    (viewing.assignedAgent as any)?.id ?? viewing.assignedAgent ?? (viewing.property as any)?.assignedAgent?.id ?? '',
  )
  if (user.role === 'agent' && assignedId !== Number(user.id)) {
    return NextResponse.json({ error: 'You can only manage your own viewings.' }, { status: 403 })
  }

  const allowedActions = ['confirm', 'reschedule', 'cancel', 'complete', 'no_show']
  if (!allowedActions.includes(action)) {
    return NextResponse.json({ error: 'Unknown action.' }, { status: 400 })
  }

  const customerId = viewing.customer ? Number((viewing.customer as any)?.id ?? viewing.customer) : null
  let data: Record<string, any> = {}
  if (action === 'confirm') data.status = 'confirmed'
  else if (action === 'cancel') data.status = 'cancelled'
  else if (action === 'complete') {
    data.status = 'completed'
    if (customerFeedback !== undefined) data.customerFeedback = customerFeedback
    if (interestLevel !== undefined) data.interestLevel = interestLevel
    if (nextAction !== undefined) data.nextAction = nextAction
  } else if (action === 'no_show') data.status = 'no_show'
  else if (action === 'reschedule') {
    if (!body.date) return NextResponse.json({ error: 'New date is required.' }, { status: 400 })
    const requestedDate = new Date(`${body.date}T${body.time || '10:00'}:00`)
    if (Number.isNaN(requestedDate.getTime()))
      return NextResponse.json({ error: 'Invalid date.' }, { status: 400 })
    if (requestedDate.getTime() <= Date.now())
      return NextResponse.json({ error: 'Viewing date must be in the future.' }, { status: 400 })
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
    const customerObj = viewing.customer as any
    await notifyCustomer(
      payload,
      customerId,
      'Viewing update',
      `Your viewing has been ${labels[action]}.`,
      customerObj && typeof customerObj === 'object' ? customerObj : null,
      {
        key: 'viewing_status_updated',
        data: {
          propertyTitle: localizedValue((viewing.property as any)?.title) ?? '',
          status: labels[action] ?? action,
        },
      },
    )
    return NextResponse.json({ id: updated.id, status: updated.status })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? 'Could not update viewing.' }, { status: 500 })
  }
}
