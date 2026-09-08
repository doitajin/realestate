import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { unauthorized } from '@/lib/routeGuard'

export const POST = async (_request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user) return unauthorized()

  const { id } = await params
  const reviewId = Number(id)
  if (!Number.isFinite(reviewId)) {
    return NextResponse.json({ error: 'Invalid review id.' }, { status: 400 })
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

    // Only customers may mark reviews as helpful.
    if (user.role !== 'customer') {
      return NextResponse.json({ error: 'Only customers can vote helpful.' }, { status: 403 })
    }

    // Only approved reviews can receive helpful votes.
    if ((review as any).status !== 'approved') {
      return NextResponse.json({ error: 'Review is not approved.' }, { status: 400 })
    }

    const voters: Array<string | number> = ((review as any).helpfulVoters as Array<string | number>) ?? []
    const userId = String(user.id)

    if (voters.includes(user.id) || voters.includes(userId)) {
      return NextResponse.json({ error: 'Already voted.' }, { status: 409 })
    }

    const nextVoters = [...voters, user.id]
    const nextCount = nextVoters.length

    await payload.update({
      collection: 'reviews',
      id: reviewId,
      data: {
        helpfulCount: nextCount,
        helpfulVoters: nextVoters,
      } as any,
      overrideAccess: true,
    })

    return NextResponse.json({ helpfulCount: nextCount, voted: true }, { status: 200 })
  } catch (err: any) {
    const message = err?.message ?? 'Could not vote.'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
