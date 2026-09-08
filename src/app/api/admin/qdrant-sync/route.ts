/**
 * GET / POST /api/admin/qdrant-sync
 *
 * One-time bulk indexing of all published properties into Qdrant Cloud.
 * Use this to seed Qdrant on first setup or after re-indexing is needed.
 *
 * Requires: super_admin or admin role.
 * Returns: { indexed, skipped, errors } counts.
 */

import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { authenticate } from '@/lib/auth'
import { headers } from 'next/headers'
import { upsertProperty, isQdrantConfigured } from '@/lib/qdrant'
import { guardPermission } from '@/lib/routeGuard'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Generous timeout — large collections may take a while to embed
export const maxDuration = 300

async function handleSync(req: NextRequest) {
  const payload = await getPayload({ config: await config })

  // Admin-only access (defense-in-depth: role + feature check)
  const { user } = await authenticate(payload, await headers())
  const denied = guardPermission(user, 'properties', 'Admin access required.')
  if (denied) return denied
  if (!user || (user.role !== 'super_admin' && user.role !== 'admin')) {
    return NextResponse.json({ error: 'Unauthorized. Please login as admin first.' }, { status: 403 })
  }

  if (!isQdrantConfigured()) {
    return NextResponse.json(
      { error: 'Qdrant is not configured. Set QDRANT_URL and QDRANT_API_KEY in .env.' },
      { status: 503 },
    )
  }

  let indexed = 0
  let skipped = 0
  let errors = 0
  let page = 1
  const pageSize = 50

  console.log('[qdrant-sync] Starting bulk sync…')

  while (true) {
    const { docs, totalDocs, hasNextPage } = await payload.find({
      collection: 'properties',
      where: { status: { equals: 'published' }, visibility: { equals: 'public' } },
      limit: pageSize,
      page,
      depth: 2,
      locale: 'en',
    })

    if (docs.length === 0) break

    console.log(`[qdrant-sync] Processing page ${page} — ${docs.length} properties (total: ${totalDocs})`)

    for (const doc of docs as Array<Record<string, any>>) {
      try {
        await upsertProperty(doc)
        indexed++
      } catch (err) {
        console.error(`[qdrant-sync] Failed for property ${doc.id}:`, err)
        errors++
      }
    }

    if (!hasNextPage) break
    page++
  }

  console.log(`[qdrant-sync] Complete — indexed: ${indexed}, skipped: ${skipped}, errors: ${errors}`)

  return NextResponse.json({
    success: true,
    indexed,
    skipped,
    errors,
    message: `Sync complete. ${indexed} properties indexed into Qdrant Cloud.`,
  })
}

export async function GET(req: NextRequest) {
  return handleSync(req)
}

export async function POST(req: NextRequest) {
  return handleSync(req)
}
