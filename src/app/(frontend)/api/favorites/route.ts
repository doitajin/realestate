import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'

export const GET = async () => {
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user) return NextResponse.json({ ids: [] })

  try {
    const result = await payload.find({
      collection: 'favorites',
      where: { customer: { equals: user.id } },
      limit: 500,
      user,
      depth: 0,
    })
    return NextResponse.json({ ids: result.docs.map((f) => String(f.property)) })
  } catch (err: any) {
    return NextResponse.json({ ids: [], error: err?.message ?? 'Could not load favorites.' }, { status: 500 })
  }
}

export const POST = async (request: Request) => {
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })

  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const { property } = body
  if (!property) return NextResponse.json({ error: 'Property is required.' }, { status: 400 })

  try {
    const existing = await payload.find({
      collection: 'favorites',
      where: { customer: { equals: user.id }, property: { equals: property } },
      limit: 1,
      user,
    })
    if (existing.totalDocs > 0) {
      return NextResponse.json({ id: existing.docs[0].id, state: 'exists' }, { status: 200 })
    }
    const fav = await payload.create({
      collection: 'favorites',
      data: { customer: user.id, property: Number(property) },
      user,
    })
    return NextResponse.json({ id: fav.id, state: 'added' }, { status: 201 })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? 'Could not favorite.' }, { status: 500 })
  }
}

export const DELETE = async (request: Request) => {
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const property = searchParams.get('property')
  if (!property) return NextResponse.json({ error: 'Property is required.' }, { status: 400 })

  try {
    const existing = await payload.find({
      collection: 'favorites',
      where: { customer: { equals: user.id }, property: { equals: property } },
      limit: 1,
      user,
    })
    if (existing.totalDocs > 0) {
      await payload.delete({ collection: 'favorites', id: existing.docs[0].id, user })
    }
    return NextResponse.json({ state: 'removed' }, { status: 200 })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? 'Could not remove favorite.' }, { status: 500 })
  }
}
