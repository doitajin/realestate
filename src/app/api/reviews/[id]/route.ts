import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { unauthorized } from '@/lib/routeGuard'

export const PATCH = async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user) return unauthorized()

  const { id } = await params

  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const data: any = {}
  if (typeof body.overall === 'number') data.overall = body.overall
  if (typeof body.title === 'string') data.title = body.title.slice(0, 120)
  if (typeof body.comment === 'string') data.comment = body.comment
  if (body.criteria && typeof body.criteria === 'object') {
    const targetType = body.targetType
    if (['property', 'agent', 'project'].includes(targetType)) {
      data[`${targetType}Criteria`] = body.criteria
    }
  }

  try {
    const review = await payload.update({
      collection: 'reviews',
      id,
      data,
      user,
      overrideAccess: false,
      depth: 0,
    })
    return NextResponse.json({ id: review.id, status: review.status }, { status: 200 })
  } catch (err: any) {
    const message = err?.message ?? 'Could not update review.'
    const status = /not have permission|forbidden/i.test(message) ? 403 : 400
    return NextResponse.json({ error: message }, { status })
  }
}

export const DELETE = async (_request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user) return unauthorized()

  const { id } = await params

  try {
    await payload.delete({
      collection: 'reviews',
      id,
      user,
      overrideAccess: false,
      depth: 0,
    })
    return NextResponse.json({ state: 'removed' }, { status: 200 })
  } catch (err: any) {
    const message = err?.message ?? 'Could not delete review.'
    const status = /not have permission|forbidden/i.test(message) ? 403 : 400
    return NextResponse.json({ error: message }, { status: status })
  }
}
