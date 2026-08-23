import { getPayload } from 'payload'
import config from '@/payload.config'
import { DeveloperCard } from '@/components/DeveloperCard'
import { buildPageMetadata } from '@/lib/siteSettings'

export const dynamic = 'force-dynamic'

export const metadata = await buildPageMetadata({
  title: 'Developers',
  description: 'Meet the developers building Oman’s next communities.',
})

export default async function DevelopersPage() {
  const payload = await getPayload({ config: await config })

  const { docs: developers } = await payload
    .find({ collection: 'developers', limit: 100, depth: 1, locale: 'en' })
    .catch(() => ({ docs: [] as any[] }))

  // Count active projects per developer.
  const { docs: projects } = await payload
    .find({ collection: 'projects', where: { status: { equals: 'active' } }, limit: 500, depth: 0 })
    .catch(() => ({ docs: [] as any[] }))
  const counts = new Map<string, number>()
  for (const proj of projects) {
    if (!proj.developer) continue
    const key = String((proj.developer as any).id ?? proj.developer)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }

  return (
    <div>
      <h1>Developers</h1>
      <p className="muted">Trusted developers behind Oman’s residential and commercial projects.</p>
      {developers.length === 0 ? (
        <p className="empty">No developers listed yet.</p>
      ) : (
        <div className="property-grid">
          {developers.map((d: any) => (
            <DeveloperCard key={d.id} developer={{ ...d, projectCount: counts.get(String(d.id)) ?? 0 }} />
          ))}
        </div>
      )}
    </div>
  )
}