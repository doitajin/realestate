import { getPayload } from 'payload'
import config from '@/payload.config'
import { sendVerificationToEmail } from '@/lib/verification'
import { NextResponse } from 'next/server'

export const POST = async (request: Request) => {
  const payload = await getPayload({ config: await config })

  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const { name, email, password, phone } = body
  if (!name?.trim())
    return NextResponse.json({ field: 'name', error: 'Name is required.' }, { status: 400 })
  if (!email) return NextResponse.json({ field: 'email', error: 'Email is required.' }, { status: 400 })
  if (!password || password.length < 8) {
    return NextResponse.json({ field: 'password', error: 'Password must be at least 8 characters.' }, { status: 400 })
  }

  try {
    const user = await payload.create({
      collection: 'users',
      data: {
        name: name.trim(),
        email,
        password,
        phone: typeof phone === 'string' ? phone.trim() : '',
        role: 'customer',
        status: 'active',
        preferredLanguage: 'en',
      },
      overrideAccess: true,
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
      return NextResponse.json({ field: 'email', error: 'An account with this email already exists.' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Could not create account.' }, { status: 500 })
  }
}