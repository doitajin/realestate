import { NextRequest, NextResponse } from 'next/server'
import { getSiteBrand } from '@/lib/siteSettings'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const revalidate = 3600

const ALLOWED_SIZES = new Set([180, 192, 512])
const FALLBACK: Record<number, string> = {
  180: '/apple-touch-icon.png',
  192: '/icons/icon-192.png',
  512: '/icons/icon-512.png',
}

/**
 * GET /api/pwa-icon?size=192|180|512 — square PWA icon auto-resized from the
 * Site Settings → PWA Install Icon upload (contain-fit on transparent canvas,
 * so landscape logos are letterboxed, never cropped). Falls back to the
 * built-in static icon when no upload is set or processing fails.
 */
export async function GET(req: NextRequest) {
  const raw = Number(new URL(req.url).searchParams.get('size') ?? 512)
  const size = ALLOWED_SIZES.has(raw) ? raw : 512

  const fallback = async () => {
    const res = await fetch(new URL(FALLBACK[size], req.url)).catch(() => null)
    if (!res || !res.ok) return NextResponse.json({ error: 'Icon unavailable' }, { status: 404 })
    const buf = await res.arrayBuffer()
    return new NextResponse(buf, {
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=86400, stale-while-revalidate=86400',
      },
    })
  }

  try {
    const brand = await getSiteBrand().catch(() => null)
    const src = brand?.pwaIcon?.url
    if (!src || !/^https?:\/\//.test(src) && !src.startsWith('/')) return fallback()

    const absolute = src.startsWith('/') ? new URL(src, req.url).toString() : src
    const upstream = await fetch(absolute, { next: { revalidate: 3600 } })
    if (!upstream.ok) return fallback()

    const { default: sharp } = await import('sharp')
    const image = sharp(Buffer.from(await upstream.arrayBuffer()))
    const meta = await image.metadata()
    // Reject tiny sources instead of upscaling them into a blurry icon.
    if (!meta.width || !meta.height || meta.width < 192 || meta.height < 192) {
      return fallback()
    }
    const png = await image
      .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer()

    return new NextResponse(new Uint8Array(png), {
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=86400, stale-while-revalidate=86400',
      },
    })
  } catch {
    return fallback()
  }
}
