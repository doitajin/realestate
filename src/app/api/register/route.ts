import { getPayload } from 'payload'
import config from '@/payload.config'
import { sendVerificationToEmail } from '@/lib/verification'
import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { clientIp, getPolicyVersion, recordConsent, toPurposes } from '@/lib/consent'
import { API_ERRORS } from '@/lib/apiErrors'

export const POST = async (request: Request) => {
  const payload = await getPayload({ config: await config })
  const h = await headers()

  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ code: API_ERRORS.invalidBody }, { status: 400 })
  }

  const { name, email, password, phone, consent, locale } = body
  // Errors are codes, never prose: this response is rendered on `/ar` too, and a
  // server-rendered English sentence cannot be translated by the client. See
  // `src/lib/apiErrors.ts`.
  if (!name?.trim())
    return NextResponse.json({ field: 'name', code: API_ERRORS.invalidInput }, { status: 400 })
  if (!email)
    return NextResponse.json({ field: 'email', code: API_ERRORS.invalidInput }, { status: 400 })
  if (!password || password.length < 8) {
    return NextResponse.json({ field: 'password', code: API_ERRORS.invalidInput }, { status: 400 })
  }

  // Oman PDPL Art. 5 — no account is created without explicit consent.
  if (!consent?.privacyAccepted) {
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
        name: name.trim(),
        email,
        password,
        phone: typeof phone === 'string' ? phone.trim() : '',
        role: 'customer',
        status: 'active',
        // The form's locale, not a hardcoded `'en'`: this field drives the
        // language of every email and notification this user receives
        // (`collections/Users.ts`), so defaulting it to English sent Arabic
        // applicants English mail.
        preferredLanguage: locale === 'ar' ? 'ar' : 'en',
        consent: {
          policyVersion,
          consentedAt: new Date().toISOString(),
          marketingOptIn: !!consent?.marketingOptIn,
        },
      },
      overrideAccess: true,
    })

    void recordConsent(payload, {
      email,
      subjectId: Number(user.id),
      purposes: toPurposes(consent),
      source: 'registration',
      ipAddress: clientIp(h),
      userAgent: h.get('user-agent') ?? undefined,
      policyVersion,
    })

    // Send verification email (custom flow via lib/verification). When SMTP is not
    // configured this is a safe no-op that logs the link in dev/test.
    try {
      await sendVerificationToEmail(email, name.trim())
    } catch (e) {
      console.error('[register] verification email skipped:', (e as Error)?.message)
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
