import { authenticate } from '../../../../lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { requireRole, unauthorized, forbidden } from '@/lib/routeGuard'

const toNumber = (value: unknown) => {
  const n = Number(value)
  return Number.isFinite(n) && n >= 0 ? n : undefined
}

export const GET = async () => {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user) return unauthorized()

  const result = await payload.find({
    collection: 'saved-searches',
    where: { customer: { equals: user.id } },
    sort: '-createdAt',
    limit: 100,
    depth: 0,
    user,
  })
  return NextResponse.json(result.docs)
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
  if (!body?.name?.trim())
    return NextResponse.json({ field: 'name', error: 'Search name is required.' }, { status: 400 })

  const search = await payload.create({
    collection: 'saved-searches',
    data: {
      customer: user.id,
      name: body.name.trim(),
      purpose: body.purpose ?? undefined,
      propertyType: body.propertyType ?? undefined,
      location: body.location ?? undefined,
      minPrice: toNumber(body.minPrice),
      maxPrice: toNumber(body.maxPrice),
      bedrooms: toNumber(body.bedrooms),
      bathrooms: toNumber(body.bathrooms),
      minArea: toNumber(body.minArea),
      furnishing: body.furnishing ?? undefined,
      alertsEnabled: Boolean(body.alertsEnabled),
    },
    user,
  } as any)
  return NextResponse.json(search, { status: 201 })
}

export const PATCH = async (request: Request) => {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user) return unauthorized()

  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }
  const id = Number(body?.id)
  if (!id) return NextResponse.json({ error: 'Search id is required.' }, { status: 400 })

  const existing = await payload
    .findByID({ collection: 'saved-searches', id, depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!existing) return NextResponse.json({ error: 'Saved search not found.' }, { status: 404 })
  const ownerId = String((existing.customer as any)?.id ?? existing.customer ?? '')
  if (!requireRole(user, ['admin', 'super_admin']) && String(user.id) !== ownerId) {
    return forbidden()
  }

  const data: any = {}
  if (typeof body.name === 'string' && body.name.trim()) data.name = body.name.trim()
  if (typeof body.alertsEnabled === 'boolean') data.alertsEnabled = body.alertsEnabled
  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: 'Nothing to update.' }, { status: 400 })
  }

  const updated = await payload.update({
    collection: 'saved-searches',
    id,
    data,
    overrideAccess: true,
    user,
  } as any)
  return NextResponse.json(updated)
}

export const DELETE = async (request: Request) => {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user) return unauthorized()

  const id = Number(new URL(request.url).searchParams.get('id'))
  if (!id) return NextResponse.json({ error: 'Search id is required.' }, { status: 400 })

  const existing = await payload
    .findByID({ collection: 'saved-searches', id, depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!existing) return NextResponse.json({ error: 'Saved search not found.' }, { status: 404 })
  const ownerId = String((existing.customer as any)?.id ?? existing.customer ?? '')
  if (!requireRole(user, ['admin', 'super_admin']) && String(user.id) !== ownerId) {
    return forbidden()
  }

  await payload.delete({ collection: 'saved-searches', id, overrideAccess: true })
  return NextResponse.json({ ok: true })
}