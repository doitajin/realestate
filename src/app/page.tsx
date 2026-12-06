import { HomeClient } from '@/components/HomeClient'
import { listLocations, listProjects, listProperties } from '@/lib/repo'
import { toPublicProperty } from '@/lib/security'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const [allProperties, projects, locations] = await Promise.all([
    listProperties(),
    listProjects(),
    listLocations(),
  ])
  const published = allProperties
    .filter((p) => p.status === 'published' && p.visibility === 'public')
    .map((p) => toPublicProperty(p, null))

  return <HomeClient properties={published} projects={projects} locations={locations} />
}
