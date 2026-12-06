import type { Metadata } from 'next'
import { DevelopersGridClient } from '@/components/EntityPagesClient'
import { listDevelopers, listProjects } from '@/lib/repo'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Licensed Developers in Oman',
  description: 'Explore MOHUP-licensed master developers across the Sultanate of Oman.',
}

export default async function DevelopersPage() {
  const [developers, projects] = await Promise.all([listDevelopers(), listProjects()])
  return <DevelopersGridClient developers={developers} projects={projects} />
}
