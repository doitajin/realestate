import { authenticate } from '../../../../../lib/auth'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { unauthorized } from '@/lib/routeGuard'
import { sendVerificationToEmail } from '@/lib/verification'
import { getPayload } from 'payload'
import config from '@/payload.config'

export const POST = async (request: Request) => {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user) return unauthorized()

  try {
    await sendVerificationToEmail(user.email, user.name)
    return NextResponse.json({ sent: true })
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? 'Could not resend verification email.' },
      { status: 500 },
    )
  }
}
