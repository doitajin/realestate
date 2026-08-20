// Resolve a sized media URL from a Payload media document, falling back to the
// original upload. Works for both S3 (absolute URLs) and local disk (relative
// /media/... URLs) because the plugin populates `sizes.*.url` on upload.

export type MediaSize = 'thumbnail' | 'card' | 'medium' | 'large'

type MediaLike = {
  url?: string | null
  sizes?: Partial<Record<MediaSize, { url?: string | null } | undefined>> | null
}

/**
 * Returns the URL for a generated image size, or the original upload URL as a
 * fallback. Returns undefined when the media doc is null/empty.
 */
export function mediaUrl(
  media: MediaLike | null | undefined,
  size?: MediaSize,
): string | undefined {
  if (!media) return undefined
  if (size) {
    const sized = media.sizes?.[size]?.url
    if (sized) return sized
  }
  return media.url ?? undefined
}
