import { authenticate } from '../../../../../lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { requireRole, unauthorized, forbidden } from '@/lib/routeGuard'

const ENQUIRY_STATUSES = [
  'new',
  'contacted',
  'qualified',
  'viewing_requested',
  'viewing_scheduled',
  'negotiating',
  'converted',
  'lost',
]

export const POST = async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user) return unauthorized()
  if (!requireRole(user, ['agent', 'admin', 'super_admin'])) return forbidden()

  const { id } = await params
  const enquiryId = Number(id)
  if (!enquiryId) return NextResponse.json({ error: 'Invalid enquiry id.' }, { status: 400 })

  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const enquiry = await payload
    .findByID({ collection: 'enquiries', id: enquiryId, depth: 1, overrideAccess: true })
    .catch(() => null)
  if (!enquiry) return NextResponse.json({ error: 'Enquiry not found.' }, { status: 404 })

  if (user.role === 'agent') {
    const prop: any = enquiry.property ?? {}
    const agentId = String(
      (enquiry.assignedAgent as any)?.id ?? enquiry.assignedAgent ?? prop?.assignedAgent?.id ?? '',
    )
    if (agentId !== String(user.id)) {
      return NextResponse.json({ error: 'You can only manage your own leads.' }, { status: 403 })
    }
  }

  const data: any = {}
  if (body.status) {
    if (!ENQUIRY_STATUSES.includes(body.status)) {
      return NextResponse.json({ error: 'Unknown status.' }, { status: 400 })
    }
    data.status = body.status
  }
  if (typeof body.internalNotes === 'string' && body.internalNotes.trim()) {
    const note = `[${new Date().toLocaleString()}] ${user.name}: ${body.internalNotes.trim()}`
    data.internalNotes = enquiry.internalNotes
      ? `${enquiry.internalNotes}\n${note}`
      : note
  }
  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: 'Nothing to update.' }, { status: 400 })
  }

  try {
    const updated = await payload.update({
      collection: 'enquiries',
      id: enquiryId,
      data,
      overrideAccess: true,
      user,
    })
    return NextResponse.json({ id: updated.id, status: updated.status, internalNotes: updated.internalNotes ?? '' })
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? 'Could not update lead.' },
      { status: 500 },
    )
  }
}