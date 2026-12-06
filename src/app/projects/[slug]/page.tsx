import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ProjectDetailClient } from '@/components/EntityPagesClient'
import { listDevelopers, listProjects, listProperties } from '@/lib/repo'
import { decodeSlug, toPublicProperty } from '@/lib/security'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const decoded = decodeSlug(slug)
  const projects = await listProjects()
  const project = projects.find((p) => p.slug === decoded)
  if (!project) return { title: 'Project Not Found' }
  return {
    title: `${project.name.en} (${project.reference})`,
    description: project.shortDescription.en,
    openGraph: {
      title: project.name.en,
      description: project.shortDescription.en,
      type: 'article',
    },
  }
}

export default async function ProjectDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const decoded = decodeSlug(slug)
  const [projects, developers, allProperties] = await Promise.all([
    listProjects(),
    listDevelopers(),
    listProperties(),
  ])
  const project = projects.find((p) => p.slug === decoded)
  if (!project) notFound()

  const developer = developers.find((d) => d.id === project.developerId)
  const properties = allProperties
    .filter((p) => p.projectId === project.id && p.status === 'published' && p.visibility === 'public')
    .map((p) => toPublicProperty(p, null))

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Residence',
    name: project.name.en,
    description: project.shortDescription.en,
    address: {
      '@type': 'PostalAddress',
      addressLocality: project.locationName.en,
      addressCountry: 'OM',
    },
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProjectDetailClient project={project} developer={developer} properties={properties} />
    </>
  )
}
