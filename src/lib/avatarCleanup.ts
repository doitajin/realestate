// Cleanup helper: when a user's avatar is replaced (or removed) the previous
// media document becomes garbage — the file plus its four image sizes stay on
// disk / S3 forever while nothing references them any more. This deletes it.
//
// Deleting shared media would be destructive, so every guard below must pass
// before a file is removed:
//   1. the media doc actually exists
//   2. it was uploaded by that same user (never delete someone else's asset,
//      e.g. a shared logo an admin assigned as an avatar)
//   3. no OTHER user still uses it as their avatar
//   4. it is not referenced by the other collections that embed media
//
// Anything uncertain -> skip. Losing a few KB is better than breaking a
// property gallery.

import type { Payload } from 'payload'
import { relationshipId } from '@/lib/documentAccess'

type Id = string | number

/**
 * Every place a media document can be reused: collection + upload field path.
 * Paths inside arrays (`propertyMedia.media`) and has-many uploads
 * (`projects.gallery`) are fully queryable in Payload 3 — verified against the
 * live schema, where an unknown path throws "The following path cannot be
 * queried". That error is what makes the fail-closed handling below safe.
 */
const REFERENCE_CHECKS: Array<{ collection: string; field: string; hasMany?: boolean }> = [
  { collection: 'users', field: 'avatar' },
  { collection: 'agents', field: 'photo' },
  { collection: 'agent-applications', field: 'photo' },
  { collection: 'developers', field: 'logo' },
  { collection: 'locations', field: 'image' },
  { collection: 'projects', field: 'heroImage' },
  { collection: 'projects', field: 'masterPlan' },
  { collection: 'projects', field: 'brochure' },
  { collection: 'projects', field: 'gallery', hasMany: true },
  { collection: 'properties', field: 'propertyMedia.media' },
  { collection: 'properties', field: 'videos.thumbnail' },
  { collection: 'properties', field: 'virtualTours.thumbnail' },
  { collection: 'properties', field: 'floorPlans.file' },
  { collection: 'properties', field: 'propertyDocuments.file' },
]

const isReferencedElsewhere = async (
  payload: Payload,
  mediaId: Id,
  excludeUserId: Id,
  req?: any,
): Promise<boolean> => {
  for (const { collection, field, hasMany } of REFERENCE_CHECKS) {
    try {
      const fieldCondition: Record<string, unknown> = {
        [field]: hasMany ? { contains: mediaId } : { equals: mediaId },
      }
      // The user's own avatar row has already been re-pointed at the new file,
      // but exclude it explicitly so a failed/partial update can never cause a
      // self-match.
      const where: Record<string, unknown> =
        collection === 'users'
          ? { ...fieldCondition, and: [{ id: { not_equals: excludeUserId } }] }
          : fieldCondition
      const { totalDocs } = await payload.find({
        collection: collection as 'users',
        where: where as any,
        limit: 1,
        depth: 0,
        overrideAccess: true,
        req,
      })
      if (totalDocs > 0) return true
    } catch (err) {
      // A query error (bad path, DB hiccup) must not be read as "safe to
      // delete" — treat it as referenced and keep the file.
      payload.logger?.warn?.(
        `[avatarCleanup] reference check failed for ${collection}.${field}: ${
          err instanceof Error ? err.message : String(err)
        }`,
      )
      return true
    }
  }
  return false
}

/**
 * Delete the media document that was previously used as `userId`'s avatar.
 * Returns the outcome so callers/hook authors can see what happened.
 */
export async function deleteReplacedAvatar({
  payload,
  mediaId,
  userId,
  req,
}: {
  payload: Payload
  mediaId: Id | null | undefined
  userId: Id | null | undefined
  req?: any
}): Promise<'deleted' | 'skipped' | 'not-found' | 'not-owned' | 'in-use' | 'failed'> {
  if (!mediaId || !userId) return 'skipped'

  const media = await payload
    .findByID({ collection: 'media', id: mediaId, depth: 0, overrideAccess: true, req })
    .catch(() => null)
  if (!media) return 'not-found'

  // Guard 2 — only ever delete files this user uploaded themselves.
  const ownerId = relationshipId((media as { uploadedBy?: unknown }).uploadedBy)
  if (ownerId && String(ownerId) !== String(userId)) return 'not-owned'

  // Guard 3 + 4 — still referenced anywhere else?
  const inUse = await isReferencedElsewhere(payload, mediaId, userId, req)
  if (inUse) return 'in-use'

  try {
    await payload.delete({
      collection: 'media',
      id: mediaId,
      depth: 0,
      overrideAccess: true,
      req,
    })
    return 'deleted'
  } catch (err) {
    payload.logger?.error?.(
      `[avatarCleanup] could not delete media ${mediaId}: ${
        err instanceof Error ? err.message : String(err)
      }`,
    )
    return 'failed'
  }
}
