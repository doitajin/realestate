import {
  getSitemapEntries,
  parseSitemapId,
  renderUrlset,
  type SitemapEntry,
} from '@/lib/sitemapData'

export const dynamic = 'force-dynamic'

/**
 * One child sitemap, `/sitemap/<locale>-<group>-<page>.xml`.
 *
 * Never more than 200 URLs; the index at `/sitemap.xml` lists every one that
 * currently has content. Unknown ids return 404 rather than an empty urlset so
 * a stale link is visible instead of silently empty.
 */
export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  const item = parseSitemapId(id)
  if (!item) {
    return new Response('Not Found', { status: 404 })
  }

  let entries: SitemapEntry[] = []
  try {
    entries = await getSitemapEntries(item)
  } catch {
    entries = []
  }
  if (!entries.length) {
    return new Response('Not Found', { status: 404 })
  }

  return new Response(renderUrlset(entries, item.locale), {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
    },
  })
}
