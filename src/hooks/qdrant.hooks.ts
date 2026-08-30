/**
 * Payload afterChange hook: syncs property documents to Qdrant Cloud.
 *
 * - On create/update with status=published → upsertProperty()
 * - On update with status=archived         → deleteProperty()
 * - Runs fire-and-forget (does not await to avoid slowing down saves)
 */

import type { CollectionAfterChangeHook } from 'payload'
import { upsertProperty, deleteProperty, isQdrantConfigured } from '@/lib/qdrant'

export const syncPropertyToQdrant: CollectionAfterChangeHook = async ({
  doc,
  operation,
  previousDoc,
}) => {
  // Skip entirely if Qdrant is not configured
  if (!isQdrantConfigured()) return doc

  const status = doc.status as string | undefined

  if (status === 'published') {
    // Fire-and-forget — don't block the save response
    upsertProperty(doc).catch((err) =>
      console.error('[qdrant.hooks] upsertProperty failed:', err),
    )
  } else if (
    operation === 'update' &&
    status === 'archived' &&
    (previousDoc?.status === 'published' || previousDoc?.status === 'draft')
  ) {
    // Remove from Qdrant when a property is archived
    deleteProperty(String(doc.id)).catch((err) =>
      console.error('[qdrant.hooks] deleteProperty failed:', err),
    )
  }

  return doc
}
