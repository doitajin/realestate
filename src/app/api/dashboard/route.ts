import { NextRequest, NextResponse } from 'next/server'
import { getAuthContext, guardMutationOrigin, requireRole } from '@/lib/auth'
import {
  addFollowUpRecord,
  getFavorites,
  listAgentApplications,
  listAgents,
  listAuditLogs,
  listConsentLogs,
  listEnquiries,
  listFollowUps,
  listLocations,
  listNotifications,
  listProperties,
  listReviews,
  listSavedSearches,
  listUsers,
  listViewings,
  markNotificationsRead,
  toggleFollowUpRecord,
} from '@/lib/repo'
import { sanitizePublicUser, toPublicProperty } from '@/lib/security'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const ctx = await getAuthContext(req)
  if (!ctx) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const exportMode = searchParams.get('export') === 'true'
  const userId = ctx.user.id
  const role = ctx.user.role

  if (exportMode) {
    const [enquiries, viewings, savedSearches, favorites, consentLogs, notifications] = await Promise.all([
      listEnquiries(),
      listViewings(),
      listSavedSearches(),
      getFavorites(userId),
      listConsentLogs(ctx.user.email),
      listNotifications(userId),
    ])

    const payload = {
      exportedAt: new Date().toISOString(),
      regulation: 'Oman Personal Data Protection Law (RD 6/2022)',
      user: ctx.user,
      enquiries: enquiries
        .filter((e) => e.customerId === userId || e.guestEmail.toLowerCase() === ctx.user.email.toLowerCase())
        .map((e) => ({ ...e, internalNotes: undefined })),
      viewings: viewings.filter((v) => v.customerId === userId),
      savedSearches: savedSearches.filter((s) => s.customerId === userId),
      favoritePropertyIds: favorites,
      notifications,
      consentLogs,
    }

    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': 'attachment; filename="oman-property-pdpl-export.json"',
      },
    })
  }

  const [
    properties,
    locations,
    enquiries,
    viewings,
    followUps,
    reviews,
    notifications,
    savedSearches,
    favorites,
    agents,
  ] = await Promise.all([
    listProperties(),
    listLocations(),
    listEnquiries(),
    listViewings(),
    listFollowUps(),
    listReviews(),
    listNotifications(userId),
    listSavedSearches(),
    getFavorites(userId),
    listAgents(),
  ])

  if (role === 'customer') {
    return NextResponse.json({
      user: ctx.user,
      locations,
      properties: properties
        .filter((p) => p.status === 'published' && p.visibility === 'public')
        .map((p) => toPublicProperty(p, role)),
      enquiries: enquiries
        .filter((e) => e.customerId === userId || e.guestEmail.toLowerCase() === ctx.user.email.toLowerCase())
        .map((e) => ({ ...e, internalNotes: [] })),
      viewings: viewings.filter((v) => v.customerId === userId),
      followUps: [],
      reviews: reviews
        .filter((r) => r.customerId === userId || r.status === 'approved')
        .map((r) => ({ ...r, helpfulVoterIds: undefined })),
      notifications,
      savedSearches: savedSearches.filter((s) => s.customerId === userId),
      favorites,
      auditLogs: [],
      users: [],
      agentApplications: [],
    })
  }

  if (role === 'agent') {
    const myAgent = agents.find((a) => a.userId === userId)
    const agentId = myAgent?.id
    return NextResponse.json({
      user: ctx.user,
      locations,
      properties: properties
        .filter((p) => (agentId ? p.assignedAgentId === agentId : false) || p.status === 'published')
        .map((p) => toPublicProperty(p, role)),
      enquiries: enquiries.filter((e) => (agentId ? e.assignedAgentId === agentId : false)),
      viewings: viewings.filter((v) => (agentId ? v.assignedAgentId === agentId : false)),
      followUps: followUps.filter((f) => (agentId ? f.agentId === agentId : false)),
      reviews: reviews.filter((r) => r.status === 'approved').map((r) => ({ ...r, helpfulVoterIds: undefined })),
      notifications,
      savedSearches: [],
      favorites,
      auditLogs: [],
      users: [],
      agentApplications: [],
    })
  }

  if (!ctx.mfaVerified) {
    return NextResponse.json(
      {
        error: 'MFA verification required',
        mfaRequired: true,
        user: ctx.user,
      },
      { status: 403 },
    )
  }

  const [auditLogs, users, agentApplications] = await Promise.all([
    listAuditLogs(),
    listUsers(),
    listAgentApplications(),
  ])

  return NextResponse.json({
    user: ctx.user,
    locations,
    properties,
    enquiries,
    viewings,
    followUps,
    reviews: reviews.map((r) => ({ ...r, helpfulVoterIds: undefined })),
    notifications,
    savedSearches,
    favorites,
    auditLogs,
    users: users.map((u) => sanitizePublicUser(u)),
    agentApplications,
  })
}

export async function POST(req: NextRequest) {
  const csrfErr = guardMutationOrigin(req)
  if (csrfErr) return csrfErr

  const ctx = await getAuthContext(req)
  if (!ctx) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  }

  const body = (await req.json()) as {
    action?: 'markAllRead' | 'addFollowUp' | 'toggleFollowUp'
    leadId?: number
    title?: string
    followUpId?: number
  }

  if (body.action === 'markAllRead') {
    await markNotificationsRead(ctx.user.id)
    return NextResponse.json({ ok: true })
  }

  if (body.action === 'addFollowUp' && body.leadId && body.title) {
    const gate = requireRole(ctx, ['agent', 'admin', 'super_admin'])
    if (!gate.ok) return gate.response
    const agents = await listAgents()
    const myAgent = agents.find((a) => a.userId === gate.ctx.user.id)
    const followUp = await addFollowUpRecord(body.leadId, myAgent?.id || 144, body.title)
    return NextResponse.json({ followUp }, { status: 201 })
  }

  if (body.action === 'toggleFollowUp' && body.followUpId) {
    const gate = requireRole(ctx, ['agent', 'admin', 'super_admin'])
    if (!gate.ok) return gate.response
    const followUp = await toggleFollowUpRecord(body.followUpId)
    return NextResponse.json({ followUp })
  }

  return NextResponse.json({ error: 'Unsupported action' }, { status: 400 })
}
