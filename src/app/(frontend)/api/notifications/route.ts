import { authenticate } from '../../../../lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { requireRole, unauthorized, forbidden } from '@/lib/routeGuard'

export const GET = async () => {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user) return unauthorized()

  const result = await payload.find({
    collection: 'notifications',
    where: { user: { equals: user.id } },
    sort: '-createdAt',
    limit: 50,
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

  if (body?.markAll === true) {
    const unread = await payload.find({
      collection: 'notifications',
      where: { user: { equals: user.id }, readAt: { exists: false } },
      limit: 100,
      depth: 0,
      user,
    })
    for (const note of unread.docs) {
      await payload.update({
        collection: 'notifications',
        id: note.id,
        data: { readAt: new Date().toISOString() },
        overrideAccess: true,
        user,
      })
    }
    return NextResponse.json({ ok: true, count: unread.totalDocs })
  }

  const id = Number(body?.id)
  if (!id) return NextResponse.json({ error: 'Notification id is required.' }, { status: 400 })

  const existing = await payload
    .findByID({ collection: 'notifications', id, depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!existing) return NextResponse.json({ error: 'Notification not found.' }, { status: 404 })
  const ownerId = String((existing.user as any)?.id ?? existing.user ?? '')
  if (!requireRole(user, ['admin', 'super_admin']) && String(user.id) !== ownerId) {
    return forbidden()
  }

  await payload.update({
    collection: 'notifications',
    id,
    data: { readAt: new Date().toISOString() },
    overrideAccess: true,
    user,
  })
  return NextResponse.json({ ok: true })
}