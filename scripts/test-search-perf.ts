import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { searchProperties } from '../src/services/property.service'

async function run() {
  console.log('Initializing payload...')
  const t0 = Date.now()
  const payload = await getPayload({ config: await config })
  console.log(`Payload initialized in ${Date.now() - t0}ms`)

  console.log('\n--- Testing Fast Batch Property Search (depth 0 + batch relations) ---')
  const t1 = Date.now()

  // 1. Fetch properties with depth: 0
  const result = await payload.find({
    collection: 'properties',
    where: { status: { equals: 'published' } },
    limit: 18,
    depth: 0,
  })

  // 2. Collect unique relation IDs
  const mediaIds = new Set<string | number>()
  const typeIds = new Set<string | number>()
  const locationIds = new Set<string | number>()
  const agentIds = new Set<string | number>()

  for (const doc of result.docs) {
    if (Array.isArray(doc.propertyMedia)) {
      for (const row of doc.propertyMedia) {
        const mId = typeof row.media === 'object' ? row.media?.id : row.media
        if (mId) mediaIds.add(mId)
      }
    }
    const tId = typeof doc.propertyType === 'object' ? doc.propertyType?.id : doc.propertyType
    if (tId) typeIds.add(tId)

    const lId = typeof doc.location === 'object' ? doc.location?.id : doc.location
    if (lId) locationIds.add(lId)

    const aId = typeof doc.assignedAgent === 'object' ? doc.assignedAgent?.id : doc.assignedAgent
    if (aId) agentIds.add(aId)
  }

  // 3. Batch fetch all relations in parallel with depth: 0
  const [mediaRes, typesRes, locationsRes, agentsRes] = await Promise.all([
    mediaIds.size > 0
      ? payload.find({
          collection: 'media',
          where: { id: { in: Array.from(mediaIds) } },
          depth: 0,
          limit: mediaIds.size,
        })
      : { docs: [] },
    typeIds.size > 0
      ? payload.find({
          collection: 'property-types',
          where: { id: { in: Array.from(typeIds) } },
          depth: 0,
          limit: typeIds.size,
        })
      : { docs: [] },
    locationIds.size > 0
      ? payload.find({
          collection: 'locations',
          where: { id: { in: Array.from(locationIds) } },
          depth: 0,
          limit: locationIds.size,
        })
      : { docs: [] },
    agentIds.size > 0
      ? payload.find({
          collection: 'agents',
          where: { id: { in: Array.from(agentIds) } },
          depth: 0,
          limit: agentIds.size,
        })
      : { docs: [] },
  ])

  console.log(
    `Batch search finished in ${Date.now() - t1}ms! Properties: ${result.docs.length}, Media: ${mediaRes.docs.length}, Types: ${typesRes.docs.length}, Locations: ${locationsRes.docs.length}`,
  )

  process.exit(0)
}

run().catch((err) => {
  console.error('Error in test:', err)
  process.exit(1)
})
