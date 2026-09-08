import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'

/**
 * Data subject portability / access request (Oman PDPL Art. — right of access
 * and portability).
 *
 * Returns every personal record we hold for the authenticated user as a single
 * JSON document. Also logs the request in `data-subject-requests` so the
 * 45-day SLA is tracked for self-service requests too.
 */
const OWNED: Array<{ key: string; collection: any; where?: (id: number) => any }> = [
  { key: 'enquiries', collection: 'enquiries', where: (id) => ({ customer: { equals: id } }) },
  {
    key: 'viewingRequests',
    collection: 'viewing-requests',
    where: (id) => ({ customer: { equals: id } }),
  },
  {
    key: 'savedSearches',
    collection: 'saved-searches',
    where: (id) => ({ customer: { equals: id } }),
  },
  { key: 'favorites', collection: 'favorites', where: (id) => ({ customer: { equals: id } }) },
  { key: 'notifications', collection: 'notifications', where: (id) => ({ user: { equals: id } }) },
  { key: 'reviews', collection: 'reviews', where: (id) => ({ customer: { equals: id } }) },
  {
    key: 'consentLogs',
    collection: 'consent-logs',
    where: (id) => ({ subject: { equals: id } }),
  },
  {
    key: 'dataSubjectRequests',
    collection: 'data-subject-requests',
    where: (id) => ({ subject: { equals: id } }),
  },
]

async function collect(payload: any, collection: string, where: any) {
  const { docs } = await payload
    .find({ collection, where, limit: 1000, depth: 1, overrideAccess: true, pagination: false })
    .catch(() => ({ docs: [] as any[] }))
  return docs
}

export const GET = async () => {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())

  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })
  }

  const id = Number(user.id)
  const profile = await payload.findByID({
    collection: 'users',
    id,
    depth: 1,
    overrideAccess: true,
  })

  const bundles: Record<string, unknown> = {}
  for (const entry of OWNED) {
    bundles[entry.key] = await collect(payload, entry.collection, entry.where?.(id) ?? {})
  }

  const agentProfile = await payload
    .find({
      collection: 'agents',
      where: { user: { equals: id } },
      limit: 1,
      depth: 1,
      overrideAccess: true,
    })
    .catch(() => ({ docs: [] as any[] }))

  const exportDoc = {
    generatedAt: new Date().toISOString(),
    subject: {
      id: profile.id,
      name: (profile as any).name,
      email: (profile as any).email,
      phone: (profile as any).phone,
      role: (profile as any).role,
      status: (profile as any).status,
      preferredLanguage: (profile as any).preferredLanguage,
      timezone: (profile as any).timezone,
      buyRentPreference: (profile as any).buyRentPreference,
      budgetMin: (profile as any).budgetMin,
      budgetMax: (profile as any).budgetMax,
      preferredLocations: (profile as any).preferredLocations,
      consent: (profile as any).consent ?? null,
      deletionRequestedAt: (profile as any).deletionRequestedAt ?? null,
      createdAt: (profile as any).createdAt,
      updatedAt: (profile as any).updatedAt,
      lastLoginAt: (profile as any).lastLoginAt ?? null,
    },
    agentProfile: agentProfile.docs?.[0] ?? null,
    ...bundles,
  }

  // Register the request so it appears in the compliance register.
  try {
    await payload.create({
      collection: 'data-subject-requests',
      overrideAccess: true,
      data: {
        subject: id,
        email: (profile as any).email,
        type: 'portability',
        status: 'completed',
        channel: 'self_service',
        completedAt: new Date().toISOString(),
        details: 'Self-service data export from the customer dashboard.',
        outcome: 'JSON export delivered to the data subject immediately.',
      } as any,
    })
  } catch (err) {
    console.error('[privacy/export] failed to log the DSR:', err)
  }

  return new NextResponse(JSON.stringify(exportDoc, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="my-data-${new Date()
        .toISOString()
        .slice(0, 10)}.json"`,
      'Cache-Control': 'no-store',
    },
  })
}
