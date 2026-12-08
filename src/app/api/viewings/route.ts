import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { unauthorized } from '@/lib/routeGuard'
import { validateViewingSlot } from '@/lib/availability'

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

  const { property, date, time, customerNotes } = body
  if (!property) return NextResponse.json({ field: 'property', error: 'Property is required.' }, { status: 400 })
  if (!date) return NextResponse.json({ field: 'date', error: 'Date is required.' }, { status: 400 })
  const propertyId = Number(property)
  if (Number.isNaN(propertyId))
    return NextResponse.json({ field: 'property', error: 'Invalid property.' }, { status: 400 })

  try {
    const slotCheck = await validateViewingSlot({
      payload,
      propertyId,
      date: String(date),
      time: String(time || '10:00'),
    })
    if (!slotCheck.ok) {
      return NextResponse.json({ error: slotCheck.error }, { status: slotCheck.status })
    }
    const { requestedDate, agentId } = slotCheck
    const prop = await payload
      .findByID({ collection: 'properties', id: propertyId, depth: 0, overrideAccess: true })
      .catch(() => null)
    if (!prop) return NextResponse.json({ error: 'Property not found.' }, { status: 404 })

    // Try to link the viewing to an existing lead for this customer+property.
    let leadId: number | undefined
    if (user.id) {
      const leadRes = await payload.find({
        collection: 'enquiries',
        where: {
          and: [
            { customer: { equals: user.id } },
            { property: { equals: propertyId } },
          ],
        },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      }).catch(() => ({ docs: [] as any[] }))
      if (leadRes.docs[0]) leadId = Number(leadRes.docs[0].id)
    }

    // `overrideAccess: true` is intentional: the `customer` field has
    // `create: fieldWriteAdminOrAgent`. Using `overrideAccess: false` would
    // strip that field for authenticated customers and break the link between
    // the request and the logged-in user.
    const viewing = await payload.create({
      collection: 'viewing-requests',
      data: {
        customer: user.id,
        lead: leadId,
        property: propertyId,
        requestedDate: requestedDate.toISOString(),
        assignedAgent: prop.assignedAgent ? Number(prop.assignedAgent) : undefined,
        customerNotes: customerNotes ?? undefined,
      } as any,
      user,
      overrideAccess: true,
    })
    return NextResponse.json({ id: viewing.id, status: 'requested' }, { status: 201 })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? 'Could not create viewing request.' }, { status: 500 })
  }
}