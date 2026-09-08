import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { coerceRichText } from '../src/lib/richtext'
import { DEFAULT_NOTIFICATION_TEMPLATES } from '../src/lib/notificationTemplates'

const watchdog = setTimeout(() => {
  console.error('Seed timed out.')
  process.exit(1)
}, 150000)


async function seed() {
  const payload = await getPayload({ config: await config })
  console.log('--- Starting Seed ---')

  // 1. Super admin
  const adminEmail = 'admin@realestate.om'
  const existingAdmin = await payload.find({ collection: 'users', where: { email: { equals: adminEmail } }, limit: 1 })
  if (existingAdmin.totalDocs === 0) {
    await payload.create({
      collection: 'users',
      data: { name: 'Site Admin', email: adminEmail, password: 'Admin@12345', role: 'super_admin', status: 'active' },
    })
    console.log('Created super admin:', adminEmail)
  }

  // 2. Agent users + profiles
  const agentDefs = [
    { name: 'Ahmed Al-Balushi', email: 'agent1@realestate.om', phone: '+968 9123 4567' },
    { name: 'Fatma Al-Harthi', email: 'agent2@realestate.om', phone: '+968 9234 5678' },
  ]
  const agents: any[] = []
  for (const a of agentDefs) {
    const found = await payload.find({ collection: 'users', where: { email: { equals: a.email } }, limit: 1 })
    let user
    if (found.totalDocs === 0) {
      user = await payload.create({
        collection: 'users',
        data: { name: a.name, email: a.email, password: 'Agent@12345', role: 'agent', status: 'active', phone: a.phone },
      })
    } else {
      user = found.docs[0]
    }
    const prof = await payload.create({
      collection: 'agents',
      data: { name: a.name, user: user.id, licenseNumber: `RERA-${Math.floor(Math.random() * 9000 + 1000)}`, phone: a.phone },
    })
    agents.push({ user, profile: prof })
  }

  // 3. Locations: Muscat Governorate > Muscat > areas
  const governorate = await payload.create({ collection: 'locations', data: { name: 'Muscat', type: 'governorate', slug: 'muscat-governorate', isActive: true } })
  const wilayat = await payload.create({ collection: 'locations', data: { name: 'Muscat', type: 'wilayat', slug: 'muscat-wilayat', parent: governorate.id, isActive: true } })
  const areaDefs = [
    { name: 'Al Khuwair', slug: 'al-khuwair', lat: 23.5859, lng: 58.4184 },
    { name: 'Al Mouj', slug: 'al-mouj', lat: 23.6748, lng: 58.5375 },
    { name: 'Shati Al Qurum', slug: 'shati-al-qurum', lat: 23.6007, lng: 58.4655 },
    { name: 'Qurum', slug: 'qurum', lat: 23.588, lng: 58.454 },
  ]
  const areas = []
  for (const a of areaDefs) {
    areas.push(
      await payload.create({
        collection: 'locations',
        data: { name: a.name, type: 'area', slug: a.slug, parent: wilayat.id, isActive: true, latitude: a.lat, longitude: a.lng },
      }),
    )
  }

  // 4. Property types
  const typeDefs = [
    { name: 'Apartment', slug: 'apartment', category: 'residential' },
    { name: 'Villa', slug: 'villa', category: 'residential' },
    { name: 'Townhouse', slug: 'townhouse', category: 'residential' },
    { name: 'Office', slug: 'office', category: 'commercial' },
    { name: 'Land', slug: 'land', category: 'land' },
  ]
  const types: any[] = []
  for (const t of typeDefs) {
    types.push(await payload.create({ collection: 'property-types', data: { ...t, enabled: true, sortOrder: types.length } as any }))
  }

  // 5. Amenities
  const amenityDefs = ['Swimming Pool', 'Gym', 'Parking', 'Security', 'Balcony', 'Garden', 'Elevator', 'Sea View']
  const amenities: any[] = []
  for (const name of amenityDefs) {
    amenities.push(
      await payload.create({
        collection: 'amenities',
        data: { name, slug: name.toLowerCase().replace(/\s+/g, '-'), isActive: true, sortOrder: amenities.length },
      }),
    )
  }

  // 6. Developer + Project
  const developer = await payload.create({ collection: 'developers', data: { name: 'Oman Realty Group', slug: 'oman-realty-group' } })
  const project = await payload.create({
    collection: 'projects',
    data: { name: 'Al Mouj Residences', slug: 'al-mouj-residences', developer: developer.id, location: areas[1].id, status: 'active', completionStatus: 'ready', featured: true },
  })

  // 7. Properties
  const propertyDefs = [
    { title: 'Modern 2 Bedroom Apartment', area: areas[0], type: types[0], purpose: 'sale', price: 75000, beds: 2, baths: 2, agent: agents[0] },
    { title: 'Sea View Villa in Al Mouj', area: areas[1], type: types[1], purpose: 'sale', price: 320000, beds: 4, baths: 5, agent: agents[1] },
    { title: 'Cozy Studio Apartment for Rent', area: areas[2], type: types[0], purpose: 'rent', price: 450, pricePeriod: 'monthly', beds: 1, baths: 1, agent: agents[0] },
    { title: 'Spacious Townhouse', area: areas[3], type: types[2], purpose: 'sale', price: 180000, beds: 3, baths: 3, agent: agents[1] },
    { title: 'Prime Office Space', area: areas[0], type: types[3], purpose: 'rent', price: 1200, pricePeriod: 'monthly', beds: 0, baths: 2, agent: agents[0] },
    { title: 'Residential Plot in Al Mouj', area: areas[1], type: types[4], purpose: 'sale', price: 95000, beds: 0, baths: 0, agent: agents[1] },
  ]

  for (let i = 0; i < propertyDefs.length; i++) {
    const d = propertyDefs[i]
    await payload.create({
      collection: 'properties',
      data: {
        title: d.title,
        slug: d.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''),
        shortDescription: `${d.title} located in ${d.area.name}.`,
        description: coerceRichText(`${d.title} offering comfortable living in ${d.area.name}, Muscat. Contact our agent for details.`),
        purpose: d.purpose,
        category: d.type.category,
        propertyType: d.type.id,
        status: 'published',
        visibility: 'public',
        price: d.price,
        currency: 'OMR',
        pricePeriod: d.pricePeriod ?? 'total',
        bedrooms: d.beds,
        bathrooms: d.baths,
        area: d.beds > 0 ? 90 + i * 20 : undefined,
        furnishing: d.beds > 0 ? 'semi_furnished' : undefined,
        location: d.area.id,
        project: i === 1 || i === 5 ? project.id : undefined,
        developer: i === 1 || i === 5 ? developer.id : undefined,
        assignedAgent: d.agent.user.id,
        amenities: amenities.slice(0, 4).map((a) => a.id),
        latitude: d.area.latitude,
        longitude: d.area.longitude,
        featured: i < 2,
      } as any,
    })
  }

  // Notification templates: create the canonical keys the app resolves at send
  // time. Existing rows are left untouched so an editor's copy always wins.
  for (const tpl of DEFAULT_NOTIFICATION_TEMPLATES) {
    const existing = await payload.find({
      collection: 'notification-templates',
      where: { key: { equals: tpl.key } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    if (existing.totalDocs > 0) continue
    await payload.create({
      collection: 'notification-templates',
      data: {
        key: tpl.key,
        name: tpl.name,
        category: tpl.category,
        channel: tpl.channel,
        enabled: true,
        subject: tpl.subject,
        body: tpl.body,
        variables: tpl.variables,
        sampleData: tpl.sampleData,
      } as any,
      overrideAccess: true,
    })
    console.log(`Created notification template: ${tpl.key}`)
  }

  console.log('--- Seed Completed ---')
  clearTimeout(watchdog)
  process.exit(0)
}

seed().catch((err) => {
  console.error('Seed failed:', err)
  process.exit(1)
})
