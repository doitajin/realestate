import { getPayload } from 'payload'
import config from '@/payload.config'
import { NextResponse } from 'next/server'
import { becomeAgentSchema } from '@/lib/schemas'
import { sendVerificationToEmail } from '@/lib/verification'

/**
 * Combined "become an agent" registration.
 *
 * Unlike the legacy public `agent-applications` POST (which only collected an
 * email and forced the approval hook to mint a random password the applicant
 * never received), this endpoint lets the applicant register their own account
 * with a password. The user is created as `role: 'agent'` but `status:
 * 'pending'` so they cannot log in until an admin approves the application.
 */
export const POST = async (request: Request) => {
  const payload = await getPayload({ config: await config })

  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const parsed = becomeAgentSchema.safeParse(body)
  if (!parsed.success) {
    const first = parsed.error.issues[0]
    return NextResponse.json(
      { field: first?.path.join('.') ?? '_', error: first?.message ?? 'Invalid input.' },
      { status: 400 },
    )
  }

  const d = parsed.data

  try {
    const user = await payload.create({
      collection: 'users',
      data: {
        name: d.fullName.trim(),
        email: d.email,
        password: d.password,
        phone: typeof d.phone === 'string' ? d.phone.trim() : '',
        role: 'agent',
        status: 'pending',
        preferredLanguage: 'en',
      },
      overrideAccess: true,
    })

    await payload
      .create({
        collection: 'agent-applications',
        data: {
          fullName: d.fullName.trim(),
          email: d.email,
          phone: typeof d.phone === 'string' ? d.phone.trim() : '',
          agency: d.agency ?? '',
          licenseNumber: d.licenseNumber ?? '',
          experienceYears: d.experienceYears ?? undefined,
          location: d.location ?? '',
          bio: d.bio ?? '',
          agreeToTerms: true,
          status: 'pending',
          submittedBy: user.id,
        },
        overrideAccess: true,
      })
      .catch(() => null)

    // Best-effort email verification; safe no-op when SMTP is not configured.
    try {
      await sendVerificationToEmail(d.email, d.fullName.trim())
    } catch (e) {
      console.error('[become-agent] verification email skipped:', (e as Error)?.message)
    }

    return NextResponse.json({ id: user.id, email: user.email }, { status: 201 })
  } catch (err: any) {
    const msg = String(err?.message ?? '')
    if (/email|unique|validation/i.test(msg)) {
      return NextResponse.json(
        { field: 'email', error: 'An account with this email already exists.' },
        { status: 409 },
      )
    }
    return NextResponse.json({ error: 'Could not submit your application.' }, { status: 500 })
  }
}
