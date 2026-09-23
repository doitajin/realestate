// Resolve a sized media URL from a Payload media document, falling back to the
// original upload. Works for both S3 (absolute URLs) and local disk (relative
// /media/... URLs or localhost URLs) because the plugin populates `sizes.*.url` on upload.

import { getRuntimeServerUrl } from '@/lib/runtimeEnv'

export type MediaSize = 'thumbnail' | 'card' | 'medium' | 'large'

type MediaLike = {
  url?: string | null
  sizes?: Partial<Record<MediaSize, { url?: string | null } | undefined>> | null
}

function normalizeUrl(url: string | null | undefined): string | undefined {
  if (!url) return undefined
  try {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      const parsed = new URL(url)
      // Any application media endpoint path should always be served root-relative
      // so next/image can optimize it locally without failing remotePatterns hostname checks.
      if (
        parsed.pathname.startsWith('/api/media/file/') ||
        parsed.pathname.startsWith('/media/') ||
        parsed.pathname.startsWith('/images/')
      ) {
        return `${parsed.pathname}${parsed.search}`
      }

      // Runtime-resolved: `NEXT_PUBLIC_SERVER_URL` alone would stay frozen at
      // its build-time value inside the client bundle.
      const serverHost = new URL(getRuntimeServerUrl()).host

      // If pointing to localhost, 127.0.0.1, or the local app host, convert to root-relative path
      if (
        parsed.hostname === 'localhost' ||
        parsed.hostname === '127.0.0.1' ||
        (serverHost && parsed.host === serverHost)
      ) {
        return `${parsed.pathname}${parsed.search}`
      }
    }
  } catch {
    // Return original url if parsing fails
  }
  return url
}

/**
 * Returns the URL for a generated image size, or the original upload URL as a
 * fallback. Returns undefined when the media doc is null/empty.
 */
export function mediaUrl(
  media: MediaLike | string | null | undefined,
  size?: MediaSize,
): string | undefined {
  if (!media) return undefined
  if (typeof media === 'string') {
    return normalizeUrl(media)
  }
  if (size) {
    const sized = media.sizes?.[size]?.url
    if (sized) return normalizeUrl(sized)
  }
  return normalizeUrl(media.url)
}

