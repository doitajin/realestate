import { FavoritesClient } from '@/components/EntityPagesClient'
import { listProperties } from '@/lib/repo'
import { toPublicProperty } from '@/lib/security'

export const dynamic = 'force-dynamic'

export default async function FavoritesPage() {
  const all = await listProperties()
  const published = all
    .filter((p) => p.status === 'published' && p.visibility === 'public')
    .map((p) => toPublicProperty(p, null))
  return <FavoritesClient properties={published} />
}
