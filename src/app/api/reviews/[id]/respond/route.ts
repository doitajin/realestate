import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { unauthorized } from '@/lib/routeGuard'

export const POST = async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user) return unauthorized()

  // Only agents, admins and super_admins may respond to reviews.
  if (user.role !== 'agent' && user.role !== 'admin' && user.role !== 'super_admin') {
    return NextResponse.json({ error: 'Not authorized.' }, { status: 403 })
  }

  const { id } = await params
  const reviewId = Number(id)
  if (!Number.isFinite(reviewId)) {
    return NextResponse.json({ error: 'Invalid review id.' }, { status: 400 })
  }

  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const { body: responseBody } = body
  if (typeof responseBody !== 'string' || responseBody.trim().length === 0) {
    return NextResponse.json({ error: 'Response body is required.' }, { status: 400 })
  }
  if (responseBody.trim().length > 1000) {
    return NextResponse.json({ error: 'Response must not exceed 1000 characters.' }, { status: 400 })
  }

  try {
    const review = await payload.findByID({
      collection: 'reviews',
      id: reviewId,
      depth: 0,
      overrideAccess: true,
    })

    if (!review) {
      return NextResponse.json({ error: 'Review not found.' }, { status: 404 })
    }

    // Agents may only respond to reviews about themselves.
    if (user.role === 'agent') {
      const agentId = (review as any).agent
      const reviewAgentId =
        agentId && typeof agentId === 'object' ? agentId.id : agentId
      if (String(reviewAgentId) !== String(user.id)) {
        return NextResponse.json({ error: 'You can only respond to reviews about yourself.' }, { status: 403 })
      }
    }

    await payload.update({
      collection: 'reviews',
      id: reviewId,
      data: {
        responseBody: responseBody.trim(),
        responseBy: user.id,
        responseAt: new Date().toISOString(),
      } as any,
      overrideAccess: true,
      user,
    })

    return NextResponse.json({ success: true }, { status: 200 })
  } catch (err: any) {
    const message = err?.message ?? 'Could not submit response.'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
