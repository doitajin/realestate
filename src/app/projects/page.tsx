import type { Metadata } from 'next'
import { ProjectsGridClient } from '@/components/EntityPagesClient'
import { listDevelopers, listProjects } from '@/lib/repo'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Signature Developments & Master Projects in Oman',
  description:
    'Explore master-planned ITC and freehold developments across Al Mouj Muscat, Muscat Hills, Jebel Sifah, and Salalah.',
}

export default async function ProjectsPage() {
  const [projects, developers] = await Promise.all([listProjects(), listDevelopers()])
  return <ProjectsGridClient projects={projects} developers={developers} />
}
