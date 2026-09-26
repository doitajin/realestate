import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { getEmbedVideoUrl } from '@/lib/embed'

/**
 * The CSP `frame-src` allowlist and the iframes the app actually renders are
 * two halves of one contract. They drifted apart once already: `frame-src` was
 * an explicit list of video hosts with no `'self'`, while
 * `components/property/FloorPlanList.tsx` frames a PDF floor plan served from
 * the app's own origin (`/api/media/file/…`). Every floor plan therefore
 * violated the report-only policy in production.
 *
 * `proxy.ts` is not importable in a unit test (it pulls in `next/server`,
 * `next-intl/middleware` and the Payload runtime), so the policy is read from
 * source and asserted as text. That is enough: the failure mode is a missing
 * token, and this is the only place the policy is built.
 */
function frameSrcDirective(): string {
  const source = readFileSync(resolve(process.cwd(), 'src/proxy.ts'), 'utf8')
  // The value contains single quotes of its own (`'self'`), so it is written as
  // a double-quoted literal — match that, not the quote style used elsewhere.
  const target = source.match(/const FRAME_SRC = "([^"]*)"/)
  expect(target, 'FRAME_SRC must be a double-quoted literal in src/proxy.ts').toBeTruthy()
  return target![1]
}

describe('CSP frame-src', () => {
  it("allows 'self' so same-origin PDF floor plans can be framed", () => {
    expect(frameSrcDirective().split(' ')).toContain("'self'")
  })

  it('is wired into the policy (not an unused constant)', () => {
    const source = readFileSync(resolve(process.cwd(), 'src/proxy.ts'), 'utf8')
    expect(source).toMatch(/`frame-src \$\{FRAME_SRC\}`/)
  })

  it('allows remote media hosts, since media may live on a configured S3/CDN', () => {
    expect(frameSrcDirective().split(' ')).toContain('https:')
  })

  it('still allows every host an embed URL can resolve to', () => {
    const directive = frameSrcDirective().split(' ')
    const hosts = [
      getEmbedVideoUrl('https://www.youtube.com/watch?v=abc123'),
      getEmbedVideoUrl('https://youtu.be/abc123'),
      getEmbedVideoUrl('https://vimeo.com/12345'),
      getEmbedVideoUrl('https://www.google.com/maps/embed?pb=x'),
    ]
    expect(hosts.every(Boolean)).toBe(true)
    for (const url of hosts) {
      const origin = `https://${new URL(url!).host}`
      // youtu.be is normalised to www.youtube.com; both must be covered.
      const allowed =
        directive.includes(origin) ||
        (new URL(url!).host === 'youtu.be' && directive.includes('https://www.youtube.com'))
      expect(allowed, `${url} is not covered by frame-src`).toBe(true)
    }
  })
})

describe('getEmbedVideoUrl', () => {
  it('normalises YouTube watch and short URLs to the embed host', () => {
    expect(getEmbedVideoUrl('https://www.youtube.com/watch?v=abc123')).toBe(
      'https://www.youtube.com/embed/abc123',
    )
    expect(getEmbedVideoUrl('https://www.youtube.com/watch?v=abc123&t=30s')).toBe(
      'https://www.youtube.com/embed/abc123',
    )
    expect(getEmbedVideoUrl('https://youtu.be/abc123')).toBe('https://www.youtube.com/embed/abc123')
    expect(getEmbedVideoUrl('https://youtu.be/abc123?si=x')).toBe('https://www.youtube.com/embed/abc123')
  })

  it('normalises Vimeo URLs to the player host', () => {
    expect(getEmbedVideoUrl('https://vimeo.com/12345')).toBe('https://player.vimeo.com/video/12345')
  })

  it('passes a Google Maps embed through unchanged', () => {
    const maps = 'https://www.google.com/maps/embed?pb=abc'
    expect(getEmbedVideoUrl(maps)).toBe(maps)
  })

  /**
   * The old contract returned any unrecognised URL verbatim, which made
   * `MediaEmbedList` render an `<iframe>` for a host the CSP allowlist cannot
   * match — a guaranteed violation. Returning `null` routes that input to the
   * existing "watch video" link fallback instead.
   */
  it('refuses to frame an unrecognised host', () => {
    expect(getEmbedVideoUrl('https://example.com/tour')).toBeNull()
    expect(getEmbedVideoUrl('https://evil.test/embed')).toBeNull()
  })

  it('returns null for empty input', () => {
    expect(getEmbedVideoUrl('')).toBeNull()
  })
})
