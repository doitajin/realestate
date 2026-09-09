import { getSitemapPlan, renderSitemapIndex } from '@/lib/sitemapData'

export const dynamic = 'force-dynamic'

/**
 * Sitemap index at `/sitemap.xml`.
 *
 * Lists one child sitemap per (locale × content group), e.g.
 * `/sitemap/en-properties-0.xml`, `/sitemap/ar-pages-0.xml`. Groups with more
 * than 200 URLs get additional numbered sitemaps.
 */
export async function GET() {
  const plan = await getSitemapPlan().catch(() => [])
  return new Response(renderSitemapIndex(plan.map((item) => item.id)), {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
    },
  })
}
