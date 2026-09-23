import { describe, expect, it } from 'vitest'
import { mediaUrl } from '@/lib/mediaUrl'

describe('mediaUrl', () => {
  it('normalizes relative media URLs', () => {
    expect(mediaUrl('/api/media/file/villa.webp')).toBe('/api/media/file/villa.webp')
    expect(mediaUrl('/media/villa.webp')).toBe('/media/villa.webp')
  })

  it('normalizes absolute localhost media URLs to root-relative paths', () => {
    expect(mediaUrl('http://localhost:3000/api/media/file/villa.webp')).toBe('/api/media/file/villa.webp')
    expect(mediaUrl('http://127.0.0.1:4000/media/villa.webp')).toBe('/media/villa.webp')
  })

  it('normalizes external domain media URLs pointing to media endpoints to root-relative paths', () => {
    expect(mediaUrl('https://my-live-domain.com/api/media/file/villa.webp?prefix=media')).toBe(
      '/api/media/file/villa.webp?prefix=media',
    )
    expect(mediaUrl('https://staging.domain.com/media/villa.webp')).toBe('/media/villa.webp')
  })

  it('extracts sized image URLs', () => {
    const media = {
      url: 'https://live.com/api/media/file/orig.webp',
      sizes: {
        card: { url: 'https://live.com/api/media/file/card.webp' },
        thumbnail: { url: '/api/media/file/thumb.webp' },
      },
    }
    expect(mediaUrl(media, 'card')).toBe('/api/media/file/card.webp')
    expect(mediaUrl(media, 'thumbnail')).toBe('/api/media/file/thumb.webp')
    expect(mediaUrl(media, 'large')).toBe('/api/media/file/orig.webp')
  })
})
