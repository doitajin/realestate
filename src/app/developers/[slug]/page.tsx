import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { DeveloperDetailClient } from '@/components/EntityPagesClient'
import { listDevelopers, listProjects } from '@/lib/repo'
import { decodeSlug } from '@/lib/security'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const decoded = decodeSlug(slug)
  const developers = await listDevelopers()
  const developer = developers.find((d) => d.slug === decoded)
  if (!developer) return { title: 'Developer Not Found' }
  return {
    title: developer.name.en,
    description: developer.description.en,
  }
}

export default async function DeveloperDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const decoded = decodeSlug(slug)
  const [developers, allProjects] = await Promise.all([listDevelopers(), listProjects()])
  const developer = developers.find((d) => d.slug === decoded)
  if (!developer) notFound()
  const projects = allProjects.filter((p) => p.developerId === developer.id)
  return <DeveloperDetailClient developer={developer} projects={projects} />
}
