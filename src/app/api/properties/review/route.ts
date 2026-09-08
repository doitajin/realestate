import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { requireRole, unauthorized, forbidden, guardPermission } from '@/lib/routeGuard'

export const POST = async (request: Request) => {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user) return unauthorized()
  if (!requireRole(user, ['admin', 'super_admin'])) return forbidden('Admin access required.')
  const denied = guardPermission(user, 'properties')
  if (denied) return denied

  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const { id, action, reason } = body
  if (!id || !['approve', 'publish', 'reject'].includes(action)) {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }
  if (action === 'reject' && !reason?.trim()) {
    return NextResponse.json({ error: 'A rejection reason is required.' }, { status: 400 })
  }

  try {
    const prop = await payload
      .findByID({ collection: 'properties', id, depth: 0, overrideAccess: true })
      .catch(() => null)
    if (!prop) return NextResponse.json({ error: 'Property not found.' }, { status: 404 })

    let status: string
    let rejectionReason: string | undefined
    if (action === 'approve') {
      if (prop.status !== 'pending_review') {
        return NextResponse.json({ error: 'Only pending review properties can be approved.' }, { status: 409 })
      }
      status = 'approved'
    } else if (action === 'publish') {
      if (prop.status !== 'approved' && prop.status !== 'pending_review') {
        return NextResponse.json({ error: 'Only approved or pending review properties can be published.' }, { status: 409 })
      }
      status = 'published'
    } else {
      if (prop.status !== 'pending_review' && prop.status !== 'approved') {
        return NextResponse.json({ error: 'Only pending review or approved properties can be rejected.' }, { status: 409 })
      }
      status = 'rejected'
      rejectionReason = reason.trim()
    }

    await payload.update({
      collection: 'properties',
      id,
      data: { status, rejectionReason } as any,
      overrideAccess: true,
      user,
    })
    return NextResponse.json({ id, status }, { status: 200 })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? 'Could not update property.' }, { status: 500 })
  }
}