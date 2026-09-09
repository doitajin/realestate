import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { toPrivacyRecord } from '@/lib/privacyDto'

/**
 * Data subject portability / access request (Oman PDPL Art. — right of access
 * and portability).
 *
 * Returns the authenticated subject's exportable personal fields as a single
 * JSON document, excluding staff notes and third-party profiles. Also logs the request so the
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

async function collect(payload: any, collection: string, where: any, user: any) {
  const { docs } = await payload.find({
    collection, where, depth: 0, pagination: false, limit: 0, user,
    // The consent register is staff-only. This narrow portability exception
    // is subject-scoped by the server and serialized through its own allowlist.
    overrideAccess: collection === 'consent-logs',
  })
  return docs.map((doc: any) => toPrivacyRecord(collection, doc))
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
    depth: 0,
    user,
    overrideAccess: false,
  })

  const bundles: Record<string, unknown> = {}
  for (const entry of OWNED) {
    bundles[entry.key] = await collect(payload, entry.collection, entry.where?.(id) ?? {}, user)
  }

  const agentProfile = await payload
    .find({
      collection: 'agents',
      where: { user: { equals: id } },
      limit: 1,
      depth: 0,
      user,
      overrideAccess: false,
    })
    .catch(() => ({ docs: [] as any[] }))

  const exportDoc = {
    generatedAt: new Date().toISOString(),
    subject: toPrivacyRecord('users', profile),
    agentProfile: agentProfile.docs?.[0] ? toPrivacyRecord('agents', agentProfile.docs[0]) : null,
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
