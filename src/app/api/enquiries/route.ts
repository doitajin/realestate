import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import {
  clientIp,
  getPolicyVersion,
  recordConsent,
  toPurposes,
  type IncomingConsent,
} from '@/lib/consent'

export const POST = async (request: Request) => {
  const payload = await getPayload({ config: await config })
  const h = await headers()
  const { user } = await authenticate(payload, h)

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
    consent,
  } = body

  if ((!property && !project) || !message) {
    return NextResponse.json(
      { field: 'message', error: 'Listing / Project and message are required.' },
      { status: 400 },
    )
  }

  // Oman PDPL Art. 5 — processing an enquiry requires explicit, verifiable
  // consent to the privacy notice. Rejected server-side as well as client-side
  // so the API cannot be used to bypass the form.
  const incomingConsent = consent as IncomingConsent | undefined
  if (!incomingConsent?.privacyAccepted) {
    return NextResponse.json(
      { field: 'privacyAccepted', error: 'Consent to the privacy policy is required.' },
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

    const policyVersion = await getPolicyVersion(payload)
    const now = new Date().toISOString()

    // `overrideAccess: true` is intentional: the `customer` field has
    // `create: fieldWriteAdminOrAgent`. Using `overrideAccess: false` would
    // strip that field for authenticated customers and break the link between
    // the enquiry and the logged-in user.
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
        // Verifiable consent record stored with the enquiry itself.
        consent: {
          privacyAccepted: !!incomingConsent?.privacyAccepted,
          shareWithPartners: !!incomingConsent?.shareWithPartners,
          marketingOptIn: !!incomingConsent?.marketingOptIn,
          aiProcessingAccepted: !!incomingConsent?.aiProcessingAccepted,
          policyVersion,
          consentedAt: now,
        },
      } as any,
      user,
      overrideAccess: true,
    })

    // Append-only evidence in the consent register.
    void recordConsent(payload, {
      email: user ? (user as any)?.email : email,
      subjectId: user ? Number(user.id) : undefined,
      purposes: toPurposes(incomingConsent),
      source: 'enquiry_form',
      relatedEnquiryId: Number(enquiry.id),
      ipAddress: clientIp(h),
      userAgent: h.get('user-agent') ?? undefined,
      policyVersion,
    })

    return NextResponse.json({ id: enquiry.id }, { status: 201 })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? 'Could not create enquiry.' }, { status: 500 })
  }
}