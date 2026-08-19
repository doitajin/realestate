import { authenticate } from '../../../../lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'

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
      data: { user: admin.id, title, message, type: 'enquiry', link },
      overrideAccess: true,
    })
  }
}

export const POST = async (request: Request) => {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())

  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const { fullName, email, phone, licenseNumber, agency, experienceYears, location, bio, agreeToTerms } =
    body

  if (!fullName?.trim())
    return NextResponse.json({ field: 'fullName', error: 'Full name is required.' }, { status: 400 })
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return NextResponse.json({ field: 'email', error: 'A valid email is required.' }, { status: 400 })
  }
  if (agreeToTerms !== true) {
    return NextResponse.json({ field: 'agreeToTerms', error: 'You must agree to the agent terms.' }, { status: 400 })
  }

  try {
    const app = await payload.create({
      collection: 'agent-applications',
      data: {
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: typeof phone === 'string' ? phone.trim() : '',
        licenseNumber: typeof licenseNumber === 'string' ? licenseNumber.trim() : '',
        agency: typeof agency === 'string' ? agency.trim() : '',
        experienceYears: typeof experienceYears === 'number' ? experienceYears : undefined,
        location: typeof location === 'string' ? location.trim() : '',
        bio: typeof bio === 'string' ? bio.trim() : '',
        agreeToTerms: true,
        status: 'pending',
        submittedBy: user ? (user.id as number) : undefined,
      },
      overrideAccess: true,
    })

    await notifyAdmins(
      payload,
      'New agent application',
      `Application from ${app.fullName} (${app.email}) is pending review.`,
      '/admin/collections/agent-applications',
    )

    return NextResponse.json({ id: app.id }, { status: 201 })
  } catch (err: any) {
    const msg = String(err?.message ?? '')
    if (/email|unique|validation/i.test(msg)) {
      return NextResponse.json({ error: 'An application with this email already exists.' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Could not submit application.' }, { status: 500 })
  }
}
