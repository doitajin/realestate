import { getPayload } from 'payload'
import config from '@/payload.config'
import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import type { Metadata } from 'next'
import { authenticate } from '@/lib/auth'
import { loadCurrencyConfig } from '@/lib/format'
import { getMapSettings } from '@/lib/map/settings'
import { buildPageMetadata } from '@/lib/siteSettings'
import { locText } from '@/lib/i18n-text'
import { ProjectDetail } from '@/components/project/ProjectDetail'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const payload = await getPayload({ config: await config })
  const { docs } = await payload.find({
    collection: 'projects',
    where: { slug: { equals: slug }, status: { equals: 'active' } },
    limit: 1,
    depth: 0,
    locale: 'en',
  })
  const project = docs[0]
  if (!project) return buildPageMetadata({ title: 'Project not found' })
  const name = locText((project as any).name) || 'Project'
  return buildPageMetadata({
    title: name,
    description: locText((project as any).description)?.slice(0, 160) || undefined,
    path: `/projects/${slug}`,
  })
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  await loadCurrencyConfig()

  const { docs } = await payload.find({
    collection: 'projects',
    where: { slug: { equals: slug }, status: { equals: 'active' } },
    limit: 1,
    depth: 2,
    locale: 'en',
  })
  const project = docs[0]
  if (!project) notFound()

  const mapSettings = await getMapSettings()

  return (
    <ProjectDetail project={project} user={user} mapSettings={mapSettings} slug={slug} payload={payload} />
  )
}
