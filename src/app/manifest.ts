import type { MetadataRoute } from 'next'
import { getSiteSettings, getSiteBrand } from '@/lib/siteSettings'

export const dynamic = 'force-dynamic'

/**
 * Web app manifest (served at /manifest.webmanifest, auto-linked by Next).
 * Brand-aware: name + theme color come from Site Settings with static fallbacks.
 */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const [settings, brand] = await Promise.all([
    getSiteSettings().catch(() => null),
    getSiteBrand().catch(() => null),
  ])
  const name = brand?.companyName || 'Oman Real Estate'
  const themeColor = settings?.theme?.primary || '#146356'

  // Operator-uploaded icon (Site Settings → PWA Install Icon) wins when it is
  // at least 192px. /api/pwa-icon auto-resizes it to exact square PNGs
  // (contain-fit, never cropped). Otherwise fall back to built-in icons.
  const pwa = brand?.pwaIcon
  const customOk = pwa && (pwa.width ?? 0) >= 192 && (pwa.height ?? 0) >= 192

  const icons: MetadataRoute.Manifest['icons'] = customOk
    ? [
        { src: '/api/pwa-icon?size=192', sizes: '192x192', type: 'image/png' },
        { src: '/api/pwa-icon?size=512', sizes: '512x512', type: 'image/png' },
      ]
    : [
        { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
        {
          src: '/icons/maskable-512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'maskable',
        },
      ]

  return {
    name,
    short_name: name.length > 12 ? 'Real Estate' : name,
    description: 'Verified villas, apartments and developments across the Sultanate of Oman.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#ffffff',
    theme_color: themeColor,
    icons,
  }
}
