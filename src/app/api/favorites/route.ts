import { NextRequest, NextResponse } from 'next/server'
import { getAuthContext, guardMutationOrigin } from '@/lib/auth'
import { getFavorites, toggleFavoriteRecord } from '@/lib/repo'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const ctx = await getAuthContext(req)
  if (!ctx) {
    return NextResponse.json({ ids: [] })
  }
  const ids = await getFavorites(ctx.user.id)
  return NextResponse.json({ ids })
}

export async function POST(req: NextRequest) {
  const csrfErr = guardMutationOrigin(req)
  if (csrfErr) return csrfErr

  const ctx = await getAuthContext(req)
  if (!ctx) {
    return NextResponse.json({ error: 'Sign in to save favorite properties' }, { status: 401 })
  }

  const body = (await req.json()) as { propertyId?: number }
  const propertyId = Number(body.propertyId)
  if (!propertyId) {
    return NextResponse.json({ error: 'propertyId is required' }, { status: 400 })
  }

  const result = await toggleFavoriteRecord(ctx.user.id, propertyId)
  return NextResponse.json(result)
}
