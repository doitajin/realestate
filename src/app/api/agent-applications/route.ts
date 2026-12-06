import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getAuthContext, guardMutationOrigin, requireRole } from '@/lib/auth'
import {
  listAgentApplications,
  recordConsent,
  reviewAgentApplication,
  submitAgentApplication,
} from '@/lib/repo'
import { checkRateLimit, clientIp, hashPassword } from '@/lib/security'

const createAppSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(6),
  licenseNumber: z.string().min(3),
  agency: z.string().optional(),
  experienceYears: z.coerce.number().min(0).max(60).default(3),
  location: z.string().min(2).default('Muscat'),
  bio: z.string().min(10),
  password: z.string().min(8).optional(),
  agreeToTerms: z.boolean().refine((v) => v === true, { message: 'Consent is required' }),
})

export async function GET(req: NextRequest) {
  const ctx = await getAuthContext(req)
  const gate = requireRole(ctx, ['admin', 'super_admin'])
  if (!gate.ok) return gate.response

  const docs = await listAgentApplications()
  return NextResponse.json({ docs })
}

export async function POST(req: NextRequest) {
  const csrfErr = guardMutationOrigin(req)
  if (csrfErr) return csrfErr

  if (!checkRateLimit(`agent-app:${clientIp(req)}`, 10, 60_000)) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
  }

  try {
    const body = await req.json()
    const parsed = createAppSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid agent application' },
        { status: 400 },
      )
    }

    const passwordHash = parsed.data.password ? hashPassword(parsed.data.password) : undefined
    const application = await submitAgentApplication({
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      phone: parsed.data.phone,
      licenseNumber: parsed.data.licenseNumber,
      agency: parsed.data.agency,
      experienceYears: parsed.data.experienceYears,
      location: parsed.data.location,
      bio: parsed.data.bio,
      passwordHash,
    })

    await recordConsent({
      email: parsed.data.email,
      purpose: 'agent_onboarding',
      granted: true,
      source: 'become_an_agent',
    })

    return NextResponse.json({ application }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Unable to submit application' }, { status: 400 })
  }
}

export async function PATCH(req: NextRequest) {
  const csrfErr = guardMutationOrigin(req)
  if (csrfErr) return csrfErr

  const ctx = await getAuthContext(req)
  const gate = requireRole(ctx, ['admin', 'super_admin'])
  if (!gate.ok) return gate.response

  const body = (await req.json()) as {
    id?: number
    decision?: 'approved' | 'rejected'
    reviewNote?: string
  }
  if (!body.id || (body.decision !== 'approved' && body.decision !== 'rejected')) {
    return NextResponse.json({ error: 'id and valid decision are required' }, { status: 400 })
  }

  const updated = await reviewAgentApplication(
    body.id,
    body.decision,
    body.reviewNote,
    gate.ctx.user.name.en,
    gate.ctx.user.role,
  )
  if (!updated) {
    return NextResponse.json({ error: 'Application not found' }, { status: 404 })
  }
  return NextResponse.json({ application: updated })
}
