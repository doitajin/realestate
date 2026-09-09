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
  const newAssignedAgent = body?.assignedAgent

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

  const data: any = {}

  if (newStatus) {
    const allowed = ['new', 'contacted', 'qualified', 'viewing_requested', 'viewing_scheduled', 'negotiating', 'converted', 'lost']
    if (!allowed.includes(newStatus)) {
      return NextResponse.json({ error: 'Invalid status.' }, { status: 400 })
    }
    const current = lead.status
    if (current !== newStatus) {
      const permitted = TRANSITIONS[current] ?? []
      if (!permitted.includes(newStatus)) {
        return NextResponse.json(
          { error: `Cannot move status from "${current}" to "${newStatus}".` },
          { status: 422 },
        )
      }
      data.status = newStatus
    }
  }

  if (newAssignedAgent !== undefined) {
    // Only admins may assign/reassign leads.
    if (user.role !== 'admin' && user.role !== 'super_admin') {
      return NextResponse.json({ error: 'Only admins can assign leads.' }, { status: 403 })
    }
    const agentId = Number(newAssignedAgent)
    if (!agentId) {
      return NextResponse.json({ error: 'Invalid agent id.' }, { status: 400 })
    }
    const agent = await payload
      .findByID({ collection: 'users', id: agentId, depth: 0, overrideAccess: true })
      .catch(() => null)
    if (!agent || (agent as any).role !== 'agent') {
      return NextResponse.json({ error: 'Target user is not an agent.' }, { status: 400 })
    }
    data.assignedAgent = agentId
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: 'Nothing to update.' }, { status: 400 })
  }

  try {
    const updated = await payload.update({
      collection: 'enquiries',
      id: leadId,
      data,
      user,
      overrideAccess: false,
      depth: 0,
    })

    // Log activity tied to this lead.
    if (data.status) {
      await payload
        .create({
          collection: 'lead-activities',
          data: {
            lead: leadId,
            type: 'status_change',
            summary: `Status changed to ${data.status}`,
          },
          user,
          overrideAccess: false,
          depth: 0,
        } as any)
        .catch(() => null)
    }
    if (data.assignedAgent) {
      await payload
        .create({
          collection: 'lead-activities',
          data: {
            lead: leadId,
            type: 'assignment',
            summary: `Assigned to agent #${data.assignedAgent}`,
          },
          user,
          overrideAccess: false,
          depth: 0,
        } as any)
        .catch(() => null)
    }

    return NextResponse.json({ id: updated.id, status: updated.status, assignedAgent: updated.assignedAgent })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? 'Could not update lead.' }, { status: 500 })
  }
}
