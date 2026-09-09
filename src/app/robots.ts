import type { MetadataRoute } from 'next'
import { getSeo } from '@/lib/siteSettings'
import { getRuntimeServerUrl } from '@/lib/runtimeEnv'

export const dynamic = 'force-dynamic'

/**
 * Robots file driven by the `seo-settings` global.
 *
 * A `noindex` in the CMS robots directive flips the whole public site to
 * `Disallow: /` (e.g. while a staging clone is public), otherwise crawlers get
 * the sitemap index and the private surfaces stay off-limits.
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const seo = await getSeo().catch(() => null)
  const directive = (seo?.robots as string | undefined) || 'index, follow'
  const base = getRuntimeServerUrl()

  if (/noindex/i.test(directive)) {
    return {
      rules: [{ userAgent: '*', disallow: '/' }],
    }
  }

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/admin/', '/dashboard/', '/en/dashboard/', '/ar/dashboard/'],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  }
}
