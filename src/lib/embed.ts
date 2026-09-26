/**
 * Normalise a YouTube / Vimeo watch or share URL into an embeddable iframe URL.
 * Used by both property and project detail pages for the media walkthrough.
 */
export function getEmbedVideoUrl(url: string, _provider?: string): string | null {
  if (!url) return null
  if (url.includes('youtube.com/watch?v=')) {
    const id = url.split('v=')[1]?.split('&')[0]
    return id ? `https://www.youtube.com/embed/${id}` : null
  }
  if (url.includes('youtu.be/')) {
    const id = url.split('youtu.be/')[1]?.split('?')[0]
    return id ? `https://www.youtube.com/embed/${id}` : null
  }
  if (url.includes('vimeo.com/')) {
    const id = url.split('vimeo.com/')[1]?.split('?')[0]
    return id ? `https://player.vimeo.com/video/${id}` : null
  }
  // Google Maps embed API — the last host the CSP `frame-src` allowlists.
  if (url.includes('google.com/maps')) return url
  // Anything else would be framed with no host to match: CSP would report (or
  // block, in enforce mode) the iframe, and same-origin `default-src 'self'`
  // already forbids a cross-origin navigation target. `MediaEmbedList` renders
  // the plain link fallback instead. Add the host to `FRAME_SRC` (proxy.ts)
  // before extending this list.
  return null
}
