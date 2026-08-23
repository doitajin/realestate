import { authenticate } from '../../../../lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'

export const POST = async (request: Request) => {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())

  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const {
    property,
    project,
    message,
    preferredContactMethod,
    name,
    email,
    phone,
    enquiryType,
    unitInterest,
  } = body

  if ((!property && !project) || !message) {
    return NextResponse.json(
      { field: 'message', error: 'Listing / Project and message are required.' },
      { status: 400 },
    )
  }

  const propertyId = property ? Number(property) : undefined
  const projectId = project ? Number(project) : undefined

  if (property && Number.isNaN(propertyId)) {
    return NextResponse.json({ field: 'property', error: 'Invalid property ID.' }, { status: 400 })
  }
  if (project && Number.isNaN(projectId)) {
    return NextResponse.json({ field: 'project', error: 'Invalid project ID.' }, { status: 400 })
  }

  // Guests must identify themselves so the company can follow up.
  if (!user && (!name || !email)) {
    return NextResponse.json({ field: 'email', error: 'Name and email are required.' }, { status: 400 })
  }

  try {
    let assignedAgent: number | undefined

    // If property exists, auto-assign to its agent
    if (propertyId) {
      const prop = await payload
        .findByID({ collection: 'properties', id: propertyId, depth: 0, overrideAccess: true })
        .catch(() => null)
      if (prop?.assignedAgent) assignedAgent = Number(prop.assignedAgent)
    }

    const enquiry = await payload.create({
      collection: 'enquiries',
      data: {
        customer: user ? user.id : undefined,
        guestName: user ? undefined : name,
        guestEmail: user ? undefined : email,
        guestPhone: user ? undefined : phone,
        property: propertyId,
        project: projectId,
        enquiryType: enquiryType || 'general',
        unitInterest: unitInterest || 'any',
        message,
        preferredContactMethod: preferredContactMethod ?? 'email',
        assignedAgent,
      } as any,
      user,
    })
    return NextResponse.json({ id: enquiry.id }, { status: 201 })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? 'Could not create enquiry.' }, { status: 500 })
  }
}