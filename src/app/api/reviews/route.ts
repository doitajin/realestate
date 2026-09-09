import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { unauthorized } from '@/lib/routeGuard'
import { toPublicReview } from '@/lib/publicDto'

const TARGET_TYPES = ['property', 'agent', 'project'] as const
const PAGE_SIZE = 8

export const GET = async (request: Request) => {
  const { searchParams } = new URL(request.url)
  const targetType = searchParams.get('targetType')
  const targetId = searchParams.get('targetId')
  const page = Math.max(1, Number(searchParams.get('page')) || 1)

  if (!targetType || !TARGET_TYPES.includes(targetType as (typeof TARGET_TYPES)[number]) || !targetId) {
    return NextResponse.json({ error: 'targetType and targetId are required.' }, { status: 400 })
  }

  const payload = await getPayload({ config: await config })

  const field = targetType === 'property' ? 'property' : targetType === 'agent' ? 'agent' : 'project'

  try {
    const result = await payload.find({
      collection: 'reviews',
      where: {
        and: [
          { status: { equals: 'approved' } },
          { [field]: { equals: targetId } },
        ],
      },
      limit: PAGE_SIZE,
      page,
      sort: '-createdAt',
      depth: 1,
      overrideAccess: false,
    })
    return NextResponse.json({
      docs: result.docs.map(toPublicReview),
      page: result.page,
      totalPages: result.totalPages,
      totalDocs: result.totalDocs,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? 'Could not load reviews.' }, { status: 500 })
  }
}

export const POST = async (request: Request) => {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user) return unauthorized()

  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const { targetType, targetId, overall, comment, criteria } = body
  if (!targetType || !TARGET_TYPES.includes(targetType) || targetId === undefined || targetId === null) {
    return NextResponse.json({ error: 'targetType and targetId are required.' }, { status: 400 })
  }
  if (typeof overall !== 'number' || overall < 1 || overall > 5) {
    return NextResponse.json({ error: 'overall must be a number from 1 to 5.' }, { status: 400 })
  }
  if (typeof comment !== 'string' || comment.trim().length < 20) {
    return NextResponse.json({ error: 'comment must be at least 20 characters.' }, { status: 400 })
  }

  const data: any = {
    [targetType]: targetId,
    overall,
    comment: comment.trim(),
    title: typeof body.title === 'string' ? body.title.trim().slice(0, 120) : undefined,
    [`${targetType}Criteria`]: criteria ?? {},
  }

  try {
    const review = await payload.create({
      collection: 'reviews',
      data,
      user,
      overrideAccess: false,
      depth: 0,
    })
    return NextResponse.json({ id: review.id, status: review.status }, { status: 201 })
  } catch (err: any) {
    const message = err?.message ?? 'Could not submit review.'
    const status = /eligib|already reviewed|one target|login/i.test(message) ? 403 : 400
    return NextResponse.json({ error: message }, { status })
  }
}
