import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { requireRole, unauthorized, forbidden, guardPermission } from '@/lib/routeGuard'

const notifyAdmins = async (payload: any, title: string, message: string, link?: string) => {
  const admins = await payload.find({
    collection: 'users',
    where: { role: { in: ['admin', 'super_admin'] } },
    limit: 50,
    depth: 0,
    overrideAccess: true,
  })
  for (const admin of admins.docs) {
    await payload.create({
      collection: 'notifications',
      data: { user: admin.id, title, message, type: 'property', link },
      overrideAccess: true,
    })
  }
}

export const POST = async (request: Request) => {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user) return unauthorized()
  if (!requireRole(user, ['agent', 'admin', 'super_admin'])) return forbidden()
  const denied = guardPermission(user, 'properties')
  if (denied) return denied

  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }
  const id = Number(body?.id)
  if (!id) return NextResponse.json({ error: 'Property id is required.' }, { status: 400 })

  const prop = await payload
    .findByID({ collection: 'properties', id, depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!prop) return NextResponse.json({ error: 'Property not found.' }, { status: 404 })

  if (user.role === 'agent') {
    const agentId = String((prop.assignedAgent as any)?.id ?? prop.assignedAgent ?? '')
    if (agentId !== String(user.id)) {
      return NextResponse.json({ error: 'You can only submit your own properties.' }, { status: 403 })
    }
  }

  if (prop.status !== 'draft' && prop.status !== 'rejected') {
    return NextResponse.json(
      { error: 'Only draft or rejected properties can be submitted for review.' },
      { status: 409 },
    )
  }

  const updated = await payload.update({
    collection: 'properties',
    id,
    data: { status: 'pending_review' },
    overrideAccess: true,
    user,
  })
  await notifyAdmins(
    payload,
    'Property submitted for review',
    `"${prop.title}" has been submitted for review by ${user.name}.`,
    '/dashboard/admin',
  )
  return NextResponse.json({ id: updated.id, status: updated.status })
}