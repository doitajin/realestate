/**
 * Sitemap data layer — shared by `/sitemap.xml` (the index) and
 * `/sitemap/[id].xml` (each child sitemap).
 *
 * Layout: one child sitemap per (locale × content group), and each group is
 * split into further sitemaps every `SITEMAP_URL_LIMIT` URLs.
 *
 * Ids look like `en-properties-0`, `ar-pages-0`, …
 *
 * Implemented as plain route handlers rather than Next's `generateSitemaps`
 * because that API hands the handler a Promise for `id` and does not emit a
 * sitemap index at `/sitemap.xml` — which is exactly what we need here.
 */
import { getPayload } from 'payload'
import config from '@/payload.config'
import { SITE_LOCALES } from '@/lib/seoPath'
import { getRuntimeServerUrl } from '@/lib/runtimeEnv'

/** Split into a new sitemap every N URLs. */
export const SITEMAP_URL_LIMIT = 200

export type SitemapGroup = 'pages' | 'properties' | 'projects' | 'developers' | 'locations'

type EntityGroup = Exclude<SitemapGroup, 'pages'>

export const SITEMAP_GROUPS: SitemapGroup[] = [
  'pages',
  'properties',
  'projects',
  'developers',
  'locations',
]

/** Indexable static routes. `/favorites` is user-specific and
 *  `/properties/search` duplicates `/properties`, so neither is listed. */
const STATIC_PAGES = [
  '/',
  '/about',
  '/agents',
  '/become-an-agent',
  '/contact',
  '/developers',
  '/locations',
  '/privacy',
  '/projects',
  '/properties',
  '/terms',
]

/** Only rows actually reachable on the public site may be indexed. */
const FILTERS: Record<EntityGroup, Record<string, unknown>> = {
  properties: { and: [{ status: { equals: 'published' } }, { visibility: { equals: 'public' } }] },
  projects: { status: { equals: 'active' } },
  developers: {},
  locations: { isActive: { equals: true } },
}

const ROUTE: Record<EntityGroup, string> = {
  properties: '/properties',
  projects: '/projects',
  developers: '/developers',
  locations: '/locations',
}

export type SitemapEntry = {
  /** Path WITHOUT a locale prefix, e.g. `/properties/villa`. The renderer
   *  localizes it and derives the hreflang alternates from it. */
  path: string
  lastModified: string | null
}

export type SitemapPlanItem = {
  id: string
  locale: string
  group: SitemapGroup
  page: number
}

function isEntityGroup(group: SitemapGroup): group is EntityGroup {
  return group !== 'pages'
}

/** Parse `en-properties-0` back into its parts. */
export function parseSitemapId(id: string): SitemapPlanItem | null {
  const clean = id.replace(/\.xml$/, '')
  const cut = clean.lastIndexOf('-')
  if (cut <= 0) return null
  const page = Number(clean.slice(cut + 1))
  if (!Number.isInteger(page) || page < 0) return null
  const [locale, group] = clean.slice(0, cut).split('-')
  if (!SITE_LOCALES.includes(locale as (typeof SITE_LOCALES)[number])) return null
  if (!SITEMAP_GROUPS.includes(group as SitemapGroup)) return null
  return { id: clean, locale, group: group as SitemapGroup, page }
}

async function countGroup(
  payload: Awaited<ReturnType<typeof getPayload>>,
  group: SitemapGroup,
): Promise<number> {
  if (!isEntityGroup(group)) return STATIC_PAGES.length
  try {
    const { totalDocs } = await payload.count({
      collection: group as never,
      where: FILTERS[group] as never,
      overrideAccess: false,
    })
    return totalDocs
  } catch {
    return 0
  }
}

/**
 * Every child sitemap that currently has at least one URL. Recomputed per
 * request so newly published listings appear without a rebuild.
 */
export async function getSitemapPlan(): Promise<SitemapPlanItem[]> {
  const payload = await getPayload({ config: await config })
  const plan: SitemapPlanItem[] = []

  for (const locale of SITE_LOCALES) {
    for (const group of SITEMAP_GROUPS) {
      const total = await countGroup(payload, group)
      if (total <= 0) continue
      const chunks = Math.max(1, Math.ceil(total / SITEMAP_URL_LIMIT))
      for (let page = 0; page < chunks; page += 1) {
        plan.push({ id: `${locale}-${group}-${page}`, locale, group, page })
      }
    }
  }

  return plan
}

/** The URLs for one child sitemap. */
export async function getSitemapEntries(item: SitemapPlanItem): Promise<SitemapEntry[]> {
  const { locale, group, page } = item

  if (!isEntityGroup(group)) {
    return STATIC_PAGES.map((path) => ({ path, lastModified: null }))
  }

  const payload = await getPayload({ config: await config })
  let docs: Record<string, unknown>[] = []
  try {
    const result = await payload.find({
      collection: group as never,
      where: FILTERS[group] as never,
      limit: SITEMAP_URL_LIMIT,
      page: page + 1,
      depth: 0,
      locale: locale as 'en' | 'ar',
      overrideAccess: false,
    })
    docs = result.docs as Record<string, unknown>[]
  } catch {
    docs = []
  }

  const prefix = ROUTE[group]
  const entries: SitemapEntry[] = []
  for (const doc of docs) {
    const slug = doc.slug
    if (typeof slug !== 'string' || !slug.trim()) continue
    const path = `${prefix}/${slug}`
    const lastModified = typeof doc.updatedAt === 'string' ? doc.updatedAt : null
    entries.push({ path, lastModified })
  }
  return entries
}

/* ------------------------------------------------------------------ */
/* XML rendering                                                       */
/* ------------------------------------------------------------------ */

const XML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;',
}

function escapeXml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => XML_ESCAPES[char])
}

/** Absolute, locale-prefixed URL for a path. */
export function absoluteUrl(path: string): string {
  const base = getRuntimeServerUrl()
  return `${base}${path.startsWith('/') ? '' : '/'}${path}`
}

/** hreflang alternates for one path, one entry per locale. */
export function hreflang(path: string): Record<string, string> {
  return Object.fromEntries(
    SITE_LOCALES.map((locale) => [
      locale,
      absoluteUrl(path === '/' ? `/${locale}` : `/${locale}${path}`),
    ]),
  )
}

export function renderSitemapIndex(ids: string[]): string {
  const body = ids
    .map((id) => {
      const loc = escapeXml(absoluteUrl(`/sitemap/${id}.xml`))
      return `  <sitemap>\n    <loc>${loc}</loc>\n  </sitemap>`
    })
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</sitemapindex>
`
}

export function renderUrlset(entries: SitemapEntry[], locale: string): string {
  const body = entries
    .map((entry) => {
      const loc = escapeXml(
        absoluteUrl(entry.path === '/' ? `/${locale}` : `/${locale}${entry.path}`),
      )
      const lastmod = entry.lastModified
        ? `\n    <lastmod>${escapeXml(new Date(entry.lastModified).toISOString())}</lastmod>`
        : ''
      const alternates = Object.entries(hreflang(entry.path))
        .map(
          ([lang, href]) =>
            `\n    <xhtml:link rel="alternate" hreflang="${escapeXml(lang)}" href="${escapeXml(
              href,
            )}"/>`,
        )
        .join('')
      return `  <url>\n    <loc>${loc}</loc>${lastmod}${alternates}\n  </url>`
    })
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${body}
</urlset>
`
}
