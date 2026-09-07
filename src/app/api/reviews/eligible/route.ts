import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { checkReviewEligibility, hasExistingReview } from '@/lib/reviewEligibility'

const TARGET_TYPES = ['property', 'agent', 'project'] as const

/**
 * Lightweight eligibility probe so the UI can show "you can review this" /
 * "you've already reviewed this" before the customer types anything.
 * Returns `{ eligible, reason, alreadyReviewed }`.
 */
export const GET = async (request: Request) => {
  const { searchParams } = new URL(request.url)
  const targetType = searchParams.get('targetType')
  const targetId = searchParams.get('targetId')

  if (!targetType || !TARGET_TYPES.includes(targetType as (typeof TARGET_TYPES)[number]) || !targetId) {
    return NextResponse.json({ eligible: false, reason: 'no_interaction' }, { status: 200 })
  }

  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())

  if (!user || user.role !== 'customer') {
    return NextResponse.json({ eligible: false, reason: user ? 'not_customer' : 'login_required' }, { status: 200 })
  }

  const target = targetType as (typeof TARGET_TYPES)[number]
  const result = await checkReviewEligibility(payload, {
    customerId: user.id,
    role: user.role,
    targetType: target,
    targetId,
  })

  if (!result.eligible) {
    return NextResponse.json({ eligible: false, reason: result.reason ?? 'no_interaction' }, { status: 200 })
  }

  const already = await hasExistingReview(payload, {
    customerId: user.id,
    targetType: target,
    targetId,
  })

  return NextResponse.json(
    { eligible: !already, reason: already ? 'already_reviewed' : result.reason, alreadyReviewed: already },
    { status: 200 },
  )
}
