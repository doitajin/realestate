import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getAuthContext, guardMutationOrigin, requireRole } from '@/lib/auth'
import { addEnquiryRecord, listAgents, listEnquiries, updateLeadRecord } from '@/lib/repo'
import { checkRateLimit, clientIp } from '@/lib/security'
import type { LeadStatus } from '@/lib/types'

export const dynamic = 'force-dynamic'

const createEnquirySchema = z.object({
  propertyId: z.number().optional(),
  projectId: z.number().optional(),
  guestName: z.string().min(2),
  guestEmail: z.string().email(),
  guestPhone: z.string().min(6),
  preferredContactMethod: z.enum(['phone', 'whatsapp', 'email']).default('whatsapp'),
  message: z.string().min(5),
  consentAccepted: z.boolean().refine((v) => v === true, { message: 'Privacy consent is required' }),
})

export async function GET(req: NextRequest) {
  const ctx = await getAuthContext(req)
  if (!ctx) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  }

  const all = await listEnquiries()
  if (ctx.user.role === 'customer') {
    const own = all
      .filter((e) => e.customerId === ctx.user.id || e.guestEmail.toLowerCase() === ctx.user.email.toLowerCase())
      .map((e) => ({ ...e, internalNotes: [] }))
    return NextResponse.json({ docs: own })
  }

  if (ctx.user.role === 'agent') {
    const agents = await listAgents()
    const myAgent = agents.find((a) => a.userId === ctx.user.id)
    const scoped = all.filter((e) => (myAgent ? e.assignedAgentId === myAgent.id : false))
    return NextResponse.json({ docs: scoped })
  }

  if (!ctx.mfaVerified) {
    return NextResponse.json({ error: 'MFA verification required' }, { status: 403 })
  }
  return NextResponse.json({ docs: all })
}

export async function POST(req: NextRequest) {
  const csrfErr = guardMutationOrigin(req)
  if (csrfErr) return csrfErr

  if (!checkRateLimit(`enquiries:${clientIp(req)}`, 20, 60_000)) {
    return NextResponse.json({ error: 'Too many enquiries sent. Please wait a minute.' }, { status: 429 })
  }

  try {
    const ctx = await getAuthContext(req)
    const json = await req.json()
    const parsed = createEnquirySchema.safeParse(json)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid enquiry data' },
        { status: 400 },
      )
    }

    const enquiry = await addEnquiryRecord({
      propertyId: parsed.data.propertyId,
      projectId: parsed.data.projectId,
      customerId: ctx?.user.id,
      guestName: parsed.data.guestName,
      guestEmail: parsed.data.guestEmail,
      guestPhone: parsed.data.guestPhone,
      preferredContactMethod: parsed.data.preferredContactMethod,
      message: parsed.data.message,
    })

    return NextResponse.json({ enquiry: { ...enquiry, internalNotes: [] } }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }
}

export async function PATCH(req: NextRequest) {
  const csrfErr = guardMutationOrigin(req)
  if (csrfErr) return csrfErr

  const ctx = await getAuthContext(req)
  const gate = requireRole(ctx, ['agent', 'admin', 'super_admin'])
  if (!gate.ok) return gate.response

  const body = (await req.json()) as {
    id?: number
    status?: LeadStatus
    internalNote?: string
    assignedAgentId?: number
  }
  if (!body.id) {
    return NextResponse.json({ error: 'Lead id is required' }, { status: 400 })
  }

  const all = await listEnquiries()
  const lead = all.find((e) => e.id === body.id)
  if (!lead) {
    return NextResponse.json({ error: 'Lead not found' }, { status: 404 })
  }

  const isStaff = gate.ctx.user.role === 'admin' || gate.ctx.user.role === 'super_admin'
  if (!isStaff) {
    const agents = await listAgents()
    const myAgent = agents.find((a) => a.userId === gate.ctx.user.id)
    if (!myAgent || lead.assignedAgentId !== myAgent.id) {
      return NextResponse.json({ error: 'Agents may update only their assigned leads' }, { status: 403 })
    }
    if (body.assignedAgentId && body.assignedAgentId !== lead.assignedAgentId) {
      return NextResponse.json({ error: 'Only admins can reassign leads' }, { status: 403 })
    }
  }

  const updated = await updateLeadRecord(body.id, {
    status: body.status,
    internalNote: body.internalNote,
    assignedAgentId: isStaff ? body.assignedAgentId : undefined,
  })
  return NextResponse.json({ enquiry: updated })
}
