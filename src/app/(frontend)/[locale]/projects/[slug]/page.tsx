import { cache } from 'react'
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

export const dynamic = 'force-dynamic'

const getProject = cache(async (slug: string, locale: string) => {
  const payload = await getPayload({ config: await config })
  const { docs } = await payload.find({
    collection: 'projects',
    where: { slug: { equals: slug }, status: { equals: 'active' } },
    limit: 1,
    depth: 2,
    locale: locale as any,
  })
  return docs[0] ?? null
})

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const locale = await getLocale()
  const project = await getProject(slug, locale)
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
    path: `/projects/${slug}`,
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

  const [payload, project, mapSettings] = await Promise.all([
    getPayload({ config: await config }),
    getProject(slug, locale),
    getMapSettings(),
    loadCurrencyConfig(),
  ])

  if (!project) notFound()

  const { user } = await authenticate(payload, await headers())

  return (
    <ProjectDetail project={project} user={user} mapSettings={mapSettings} slug={slug} payload={payload} />
  )
}
