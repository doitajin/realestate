import { getPayload } from 'payload'
import config from '../src/payload.config'

async function seed() {
  const payload = await getPayload({ config: await config })

  console.log('--- Starting Seed ---')

  // 1. Create Users (Agent)
  const agentUser = await payload.create({
    collection: 'users',
    data: { name: 'John Agent', email: 'agent@example.com', password: 'password', role: 'agent' },
  })

  // 2. Create Agent Profile
  const agent = await payload.create({
    collection: 'agents',
    data: { name: 'John Agent', user: agentUser.id },
  })

  // 3. Create Locations
  const location = await payload.create({
    collection: 'locations',
    data: { name: 'Al Khuwair', type: 'area' },
  })

  // 4. Create PropertyTypes
  const type = await payload.create({
    collection: 'property-types',
    data: { name: 'Apartment', slug: 'apartment' },
  })

  // 5. Create Property
  await payload.create({
    collection: 'properties',
    data: {
      title: 'Modern 2 Bedroom Apartment',
      slug: 'modern-2-bedroom-apartment',
      status: 'published',
      price: 75000,
      propertyType: type.id,
      location: location.id,
      assignedAgent: agent.id,
    },
  })

  console.log('--- Seed Completed ---')
  process.exit(0)
}

seed()
