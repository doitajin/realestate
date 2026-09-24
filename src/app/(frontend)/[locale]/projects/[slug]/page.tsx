import { getPayload } from 'payload'
import config from '@/payload.config'
import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import type { Metadata } from 'next'
import { authenticate } from '@/lib/auth'
import { loadCurrencyConfig } from '@/lib/format'
import { getMapSettings } from '@/lib/map/settings'
import { buildPageMetadata, extractEntitySeo } from '@/lib/siteSettings'
import { locText } from '@/lib/i18n-text'
import { ProjectDetail } from '@/components/project/ProjectDetail'
import { getLocale } from 'next-intl/server'
import { cachedProjectDetail } from '@/lib/cachedQueries'
import { resolveSlugWithFallback, decodeSlug } from '@/lib/slugResolution'

export const dynamic = 'force-dynamic'

/**
 * One resolver, shared by `generateMetadata` and the page body. `generateMetadata`
 * resolves with `redirect: false` so it can still emit a correct title and a
 * canonical link; the page body performs the redirect — see
 * `lib/slugResolution.ts` for why the response cannot carry a real 308.
 */
const resolveProject = async (slug: string, locale: string, redirect = true) => {
  const payload = await getPayload({ config: await config })
  return resolveSlugWithFallback<Record<string, any>>({
    payload,
    collection: 'projects',
    slug,
    locale,
    fallbackLocale: 'en',
    where: [{ status: { equals: 'active' } }],
    fetchDetail: (s, l) => cachedProjectDetail(s, l),
    href: (s, l) => `/${l}/projects/${encodeURIComponent(s)}`,
    redirect,
  })
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const locale = await getLocale()
  const { doc: project, canonicalSlug } = await resolveProject(decodeSlug(slug), locale, false)
  if (!project) return buildPageMetadata({ title: 'Project not found' })
  const seo = extractEntitySeo(project)
  const fallbackTitle = locText((project as any).name, locale) || 'Project'
  const title = seo.title || fallbackTitle
  const description = (
    seo.description ||
    locText((project as any).shortDescription, locale) ||
    locText((project as any).description, locale)
  )?.slice(0, 160)
  return buildPageMetadata({
    title,
    description: description || undefined,
    image: seo.image,
    path: `/projects/${canonicalSlug ?? decodeSlug(slug)}`,
    locale,
  })
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const locale = await getLocale()
  const decodedSlug = decodeSlug(slug)

  const [resolved, mapSettings] = await Promise.all([
    resolveProject(decodedSlug, locale),
    getMapSettings(),
    loadCurrencyConfig(),
  ])
  const project = resolved.doc

  if (!project) notFound()

  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())

  return (
    <ProjectDetail project={project} user={user} mapSettings={mapSettings} slug={decodedSlug} payload={payload} />
  )
}
