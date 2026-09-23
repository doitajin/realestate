import { getPayload } from 'payload'
import config from '@/payload.config'
import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { makeBecomeAgentSchema } from '@/lib/schemas'
import { nonDisplayedValidation } from '@/lib/validation'
import { sendVerificationToEmail } from '@/lib/verification'
import { clientIp, getPolicyVersion, recordConsent, toPurposes } from '@/lib/consent'
import { API_ERRORS } from '@/lib/apiErrors'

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
  const h = await headers()

  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ code: API_ERRORS.invalidBody }, { status: 400 })
  }

  // `nonDisplayedValidation`: this route never surfaces a Zod message — it returns
  // `API_ERRORS` codes and the client localises them — so the schema's copy is
  // unreachable. See `src/lib/validation.ts`.
  const parsed = makeBecomeAgentSchema(nonDisplayedValidation).safeParse(body)
  if (!parsed.success) {
    // The Zod message is English prose and would be rendered on `/ar`; the code
    // is all the client needs. See `src/lib/apiErrors.ts`.
    const first = parsed.error.issues[0]
    return NextResponse.json(
      { field: first?.path.join('.') ?? '_', code: API_ERRORS.invalidInput },
      { status: 400 },
    )
  }

  const d = parsed.data

  // Oman PDPL Art. 5 — explicit consent, separate from agreeing to the T&S.
  if (!body?.consent?.privacyAccepted) {
    return NextResponse.json(
      { field: 'privacyAccepted', code: API_ERRORS.privacyRequired },
      { status: 400 },
    )
  }

  try {
    const policyVersion = await getPolicyVersion(payload)
    const user = await payload.create({
      collection: 'users',
      data: {
        name: d.fullName.trim(),
        email: d.email,
        password: d.password,
        phone: typeof d.phone === 'string' ? d.phone.trim() : '',
        role: 'agent',
        status: 'pending',
        // The form's locale, not a hardcoded `'en'`: this field drives the
        // language of every email and notification this applicant receives
        // (`collections/Users.ts`, `collections/Agents.ts`), so defaulting it to
        // English sent Arabic applicants English mail.
        preferredLanguage: body?.locale === 'ar' ? 'ar' : 'en',
        consent: {
          policyVersion,
          consentedAt: new Date().toISOString(),
          marketingOptIn: !!body?.consent?.marketingOptIn,
        },
      },
      overrideAccess: true,
    })

    void recordConsent(payload, {
      email: d.email,
      subjectId: Number(user.id),
      purposes: toPurposes(body?.consent),
      source: 'agent_application',
      ipAddress: clientIp(h),
      userAgent: h.get('user-agent') ?? undefined,
      policyVersion,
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
        { field: 'email', code: API_ERRORS.emailTaken },
        { status: 409 },
      )
    }
    return NextResponse.json({ code: API_ERRORS.submitFailed }, { status: 500 })
  }
}
