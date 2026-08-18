import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'

export const GET = async () => {
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })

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
  const { user } = await payload.auth({ headers: await headers() })
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })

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
  const isAdmin = user.role === 'super_admin' || user.role === 'admin'
  if (!isAdmin && String(user.id) !== ownerId) {
    return NextResponse.json({ error: 'Not allowed.' }, { status: 403 })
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