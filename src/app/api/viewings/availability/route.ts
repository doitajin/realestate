import { getPayload } from 'payload'
import config from '@/payload.config'
import { NextResponse } from 'next/server'
import { getViewingSlotsForDate } from '@/lib/availability'

export const GET = async (request: Request) => {
  const { searchParams } = new URL(request.url)
  const rawProp = searchParams.get('property')
  const date = searchParams.get('date')

  if (!rawProp || !date) {
    return NextResponse.json(
      { error: 'Missing required query parameters: property and date.' },
      { status: 400 },
    )
  }

  const propertyId = Number(rawProp)
  if (Number.isNaN(propertyId) || propertyId <= 0) {
    return NextResponse.json({ error: 'Invalid property.' }, { status: 400 })
  }

  const payload = await getPayload({ config: await config })
  const { slots, agentId, propertyFound } = await getViewingSlotsForDate({
    payload,
    propertyId,
    date,
  })

  if (!propertyFound) {
    return NextResponse.json({ error: 'Property not found.' }, { status: 404 })
  }

  return NextResponse.json({ propertyId, date, agentId, slots })
}
