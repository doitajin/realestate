import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { requireRole, unauthorized, forbidden } from '@/lib/routeGuard'

// Allowed status transitions (spec §10). Agents may move a lead forward along
// the pipeline; "lost" is an allowed terminal outcome from any active state.
const TRANSITIONS: Record<string, string[]> = {
  new: ['contacted', 'lost'],
  contacted: ['qualified', 'lost'],
  qualified: ['viewing_requested', 'lost'],
  viewing_requested: ['viewing_scheduled', 'lost'],
  viewing_scheduled: ['negotiating', 'lost'],
  negotiating: ['converted', 'lost'],
  converted: [],
  lost: [],
}

export const PATCH = async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user) return unauthorized()
  if (!requireRole(user, ['agent', 'admin', 'super_admin'])) return forbidden()

  const { id } = await params
  const leadId = Number(id)
  if (!leadId) return NextResponse.json({ error: 'Invalid lead id.' }, { status: 400 })

  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const newStatus = body?.status
  const allowed = ['new', 'contacted', 'qualified', 'viewing_requested', 'viewing_scheduled', 'negotiating', 'converted', 'lost']
  if (!newStatus || !allowed.includes(newStatus)) {
    return NextResponse.json({ error: 'Invalid status.' }, { status: 400 })
  }

  // Load the lead (access-respecting: agents only see their assigned leads).
  const lead = await payload
    .find({
      collection: 'enquiries',
      where: { and: [
        { id: { equals: leadId } },
        ...(user.role === 'agent' ? [{ assignedAgent: { equals: user.id } }] : []),
      ] },
      limit: 1,
      depth: 0,
      user,
      overrideAccess: false,
    })
    .then((r: any) => r.docs[0] ?? null)
    .catch(() => null)
  if (!lead) return NextResponse.json({ error: 'Lead not found or not assigned to you.' }, { status: 404 })

  const current = lead.status
  if (current !== newStatus) {
    const permitted = TRANSITIONS[current] ?? []
    if (!permitted.includes(newStatus)) {
      return NextResponse.json(
        { error: `Cannot move status from "${current}" to "${newStatus}".` },
        { status: 422 },
      )
    }
  }

  try {
    const updated = await payload.update({
      collection: 'enquiries',
      id: leadId,
      data: { status: newStatus },
      user,
      overrideAccess: false,
      depth: 0,
    })

    // Log a status-change activity tied to this lead.
    await payload
      .create({
        collection: 'lead-activities',
        data: {
          lead: leadId,
          type: 'status_change',
          summary: `Status changed to ${newStatus}`,
        },
        user,
        overrideAccess: false,
        depth: 0,
      } as any)
      .catch(() => null)

    return NextResponse.json({ id: updated.id, status: updated.status })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? 'Could not update lead.' }, { status: 500 })
  }
}
