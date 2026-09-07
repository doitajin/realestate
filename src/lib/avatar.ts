// Shared avatar helpers.
//
// The `avatar` field on Users is an upload relation to `media`. Depending on
// where it is read from it is either a populated media doc (depth >= 1), a bare
// numeric media id (depth 0 / after an update), or already-resolved string.
// Every consumer used to re-implement this resolution inline, so it lives here.

import type { Payload } from 'payload'
import { mediaUrl } from '@/lib/mediaUrl'

type MediaLike = {
  url?: string | null
  filename?: string | null
  sizes?: Record<string, { url?: string | null } | undefined> | null
}

export type AvatarValue = string | number | MediaLike | null | undefined

/**
 * Resolve a URL when the relation is already populated. Returns null when the
 * value is a bare media id — callers that may see one should use
 * `resolveAvatarUrl()` instead.
 */
export function avatarUrlFromMedia(value: AvatarValue): string | null {
  if (!value) return null
  if (typeof value === 'string') return value
  if (typeof value === 'object') {
    return (
      mediaUrl(value) ?? (value.filename ? `/media/${value.filename}` : null)
    )
  }
  // Bare numeric id.
  return null
}

/** Resolve an avatar URL, fetching the media doc when only an id is available. */
export async function resolveAvatarUrl(
  payload: Payload,
  value: AvatarValue,
): Promise<string | null> {
  if (!value) return null
  if (typeof value === 'number') {
    const media = await payload
      .findByID({ collection: 'media', id: value, overrideAccess: true })
      .catch(() => null)
    return media ? (mediaUrl(media) ?? (media.filename ? `/media/${media.filename}` : null)) : null
  }
  return avatarUrlFromMedia(value)
}

/** Up to two uppercase initials from a display name, e.g. "Jane Doe" -> "JD". */
export function avatarInitials(name?: string | null): string {
  const parts = (name ?? '')
    .split(' ')
    .map((p) => p.trim()[0])
    .filter(Boolean)
  if (parts.length === 0) return 'U'
  return parts.slice(0, 2).join('').toUpperCase()
}
