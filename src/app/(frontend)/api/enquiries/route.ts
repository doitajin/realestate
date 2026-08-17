import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'

export const POST = async (request: Request) => {
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers: await headers() })

  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })
  }

  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const { property, message, preferredContactMethod } = body
  if (!property || !message) {
    return NextResponse.json({ error: 'Property and message are required.' }, { status: 400 })
  }

  try {
    const enquiry = await payload.create({
      collection: 'enquiries',
      data: {
        customer: user.id,
        property,
        message,
        preferredContactMethod: preferredContactMethod ?? 'email',
      } as any,
      user,
    })
    return NextResponse.json({ id: enquiry.id }, { status: 201 })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? 'Could not create enquiry.' }, { status: 500 })
  }
}
