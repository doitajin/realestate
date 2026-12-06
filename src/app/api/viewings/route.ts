import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getAuthContext, guardMutationOrigin } from '@/lib/auth'
import { addViewingRecord, listAgents, listViewings, updateViewingRecord } from '@/lib/repo'
import { checkRateLimit, clientIp } from '@/lib/security'
import type { ViewingStatus } from '@/lib/types'

export const dynamic = 'force-dynamic'

const createViewingSchema = z.object({
  propertyId: z.number(),
  requestedDate: z.string().min(4),
  requestedTime: z.string().min(2),
  customerNotes: z.string().optional(),
})

export async function GET(req: NextRequest) {
  const ctx = await getAuthContext(req)
  if (!ctx) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  }

  const all = await listViewings()
  if (ctx.user.role === 'customer') {
    return NextResponse.json({ docs: all.filter((v) => v.customerId === ctx.user.id) })
  }
  if (ctx.user.role === 'agent') {
    const agents = await listAgents()
    const myAgent = agents.find((a) => a.userId === ctx.user.id)
    return NextResponse.json({ docs: all.filter((v) => (myAgent ? v.assignedAgentId === myAgent.id : false)) })
  }
  if (!ctx.mfaVerified) {
    return NextResponse.json({ error: 'MFA verification required' }, { status: 403 })
  }
  return NextResponse.json({ docs: all })
}

export async function POST(req: NextRequest) {
  const csrfErr = guardMutationOrigin(req)
  if (csrfErr) return csrfErr

  const ctx = await getAuthContext(req)
  if (!ctx) {
    return NextResponse.json({ error: 'Please sign in to schedule a private viewing' }, { status: 401 })
  }
  if (!checkRateLimit(`viewings:${ctx.user.id}:${clientIp(req)}`, 15, 60_000)) {
    return NextResponse.json({ error: 'Too many viewing requests' }, { status: 429 })
  }

  try {
    const json = await req.json()
    const parsed = createViewingSchema.safeParse(json)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid viewing request' },
        { status: 400 },
      )
    }

    const existing = await listViewings()
    const duplicate = existing.find(
      (v) =>
        v.customerId === ctx.user.id &&
        v.propertyId === parsed.data.propertyId &&
        v.requestedDate === parsed.data.requestedDate &&
        v.status !== 'cancelled',
    )
    if (duplicate) {
      return NextResponse.json(
        { error: 'You already have an active viewing scheduled for this property on that date.' },
        { status: 409 },
      )
    }

    const viewing = await addViewingRecord({
      propertyId: parsed.data.propertyId,
      customerId: ctx.user.id,
      customerName: ctx.user.name.en,
      customerEmail: ctx.user.email,
      requestedDate: parsed.data.requestedDate,
      requestedTime: parsed.data.requestedTime,
      customerNotes: parsed.data.customerNotes,
    })

    return NextResponse.json({ viewing }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }
}

export async function PATCH(req: NextRequest) {
  const csrfErr = guardMutationOrigin(req)
  if (csrfErr) return csrfErr

  const ctx = await getAuthContext(req)
  if (!ctx) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  }

  const body = (await req.json()) as {
    id?: number
    status?: ViewingStatus
    requestedDate?: string
    requestedTime?: string
  }
  if (!body.id || !body.status) {
    return NextResponse.json({ error: 'id and status are required' }, { status: 400 })
  }

  const all = await listViewings()
  const target = all.find((v) => v.id === body.id)
  if (!target) {
    return NextResponse.json({ error: 'Viewing request not found' }, { status: 404 })
  }

  if (ctx.user.role === 'customer') {
    if (target.customerId !== ctx.user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    if (body.status !== 'cancelled' && body.status !== 'rescheduled') {
      return NextResponse.json({ error: 'Customers may only cancel or reschedule viewings' }, { status: 403 })
    }
  } else if (ctx.user.role === 'agent') {
    const agents = await listAgents()
    const myAgent = agents.find((a) => a.userId === ctx.user.id)
    if (!myAgent || target.assignedAgentId !== myAgent.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
  } else if (!ctx.mfaVerified) {
    return NextResponse.json({ error: 'MFA verification required' }, { status: 403 })
  }

  const updated = await updateViewingRecord(body.id, body.status, body.requestedDate, body.requestedTime)
  return NextResponse.json({ viewing: updated })
}
