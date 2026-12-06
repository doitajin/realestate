import { NextRequest, NextResponse } from 'next/server'
import { getAuthContext, guardMutationOrigin, requireRole } from '@/lib/auth'
import {
  addReviewRecord,
  checkReviewEligibility,
  listReviews,
  updateReviewRecord,
} from '@/lib/repo'
import type { ReviewItem } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const targetType = searchParams.get('targetType')
  const targetId = Number(searchParams.get('targetId') || 0)
  const includeAll = searchParams.get('includeAll') === 'true'

  const ctx = includeAll ? await getAuthContext(req) : null
  const isStaff = Boolean(ctx && (ctx.user.role === 'admin' || ctx.user.role === 'super_admin') && ctx.mfaVerified)

  const all = await listReviews()
  const docs = all
    .filter((r) => {
      if (!(includeAll && isStaff) && r.status !== 'approved') return false
      if (targetType && r.targetType !== targetType) return false
      if (targetId && r.targetId !== targetId) return false
      return true
    })
    .map((r) => ({ ...r, helpfulVoterIds: undefined }))

  return NextResponse.json({ docs })
}

export async function POST(req: NextRequest) {
  const csrfErr = guardMutationOrigin(req)
  if (csrfErr) return csrfErr

  const ctx = await getAuthContext(req)
  if (!ctx) {
    return NextResponse.json({ error: 'Please sign in to submit a review' }, { status: 401 })
  }

  const body = (await req.json()) as {
    targetType?: 'property' | 'agent' | 'project'
    targetId?: number
    overall?: number
    title?: string
    comment?: string
  }
  if (!body.targetType || !body.targetId || !body.overall || !body.title || !body.comment) {
    return NextResponse.json({ error: 'All review fields are required' }, { status: 400 })
  }

  if (ctx.user.role === 'customer') {
    const elig = await checkReviewEligibility(ctx.user.id, body.targetType, body.targetId)
    if (!elig.eligible) {
      return NextResponse.json({ error: elig.reason || 'Not eligible to review this target' }, { status: 403 })
    }
  }

  const review = await addReviewRecord({
    targetType: body.targetType,
    targetId: body.targetId,
    customerId: ctx.user.id,
    customerName: ctx.user.name.en,
    overall: body.overall,
    title: body.title,
    comment: body.comment,
  })
  return NextResponse.json({ review }, { status: 201 })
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
    status?: ReviewItem['status']
    action?: 'helpful'
    agentResponse?: string
  }
  if (!body.id) {
    return NextResponse.json({ error: 'Review id is required' }, { status: 400 })
  }

  if (body.action === 'helpful') {
    if (ctx.user.role !== 'customer') {
      return NextResponse.json({ error: 'Only customers can vote reviews helpful' }, { status: 403 })
    }
    const res = await updateReviewRecord(body.id, { helpfulVoterId: ctx.user.id })
    if (!res.review) return NextResponse.json({ error: 'Review not found' }, { status: 404 })
    if (res.conflict) return NextResponse.json({ error: 'Already voted helpful' }, { status: 409 })
    return NextResponse.json({ review: { ...res.review, helpfulVoterIds: undefined } })
  }

  if (body.agentResponse) {
    const gate = requireRole(ctx, ['agent', 'admin', 'super_admin'])
    if (!gate.ok) return gate.response
    const res = await updateReviewRecord(body.id, { agentResponse: body.agentResponse })
    if (!res.review) return NextResponse.json({ error: 'Review not found' }, { status: 404 })
    return NextResponse.json({ review: res.review })
  }

  if (body.status) {
    const gate = requireRole(ctx, ['admin', 'super_admin'])
    if (!gate.ok) return gate.response
    const res = await updateReviewRecord(body.id, {
      status: body.status,
      actorName: gate.ctx.user.name.en,
      actorRole: gate.ctx.user.role,
    })
    if (!res.review) return NextResponse.json({ error: 'Review not found' }, { status: 404 })
    return NextResponse.json({ review: res.review })
  }

  return NextResponse.json({ error: 'Unsupported review operation' }, { status: 400 })
}
