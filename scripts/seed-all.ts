import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { relationshipId } from '../src/lib/documentAccess'

const IMG = 'public/images'

async function main() {
  const payload = await getPayload({ config: await config })
  console.log('--- Complete Seed ---')

  let created = 0
  let updated = 0

  // 1. Super Admin
  const admin = await payload.find({ collection: 'users', where: { email: { equals: 'admin@realestate.om' } }, limit: 1 })
  if (!admin.docs[0]) {
    await payload.create({ collection: 'users', data: { name: 'Site Admin', email: 'admin@realestate.om', password: 'Admin@12345', role: 'super_admin', status: 'active' } })
    console.log('✓ Super Admin created')
    created++
  }

  // 2. Amenity Categories (required for amenities)
  const amenityCategories = [
    { name: 'Recreation', slug: 'recreation' },
    { name: 'Security', slug: 'security' },
    { name: 'Parking', slug: 'parking' },
    { name: 'Connectivity', slug: 'connectivity' },
    { name: 'Health & Wellness', slug: 'health-wellness' },
    { name: 'Outdoor', slug: 'outdoor' },
    { name: 'Services', slug: 'services' },
  ]
  const amenityCatDocs: Record<string, any> = {}
  for (const c of amenityCategories) {
    const existing = await payload.find({ collection: 'amenity-categories', where: { slug: { equals: c.slug } }, limit: 1 })
    if (!existing.docs[0]) {
      const d = await payload.create({ collection: 'amenity-categories', data: { name: c.name, slug: c.slug, isActive: true } })
      amenityCatDocs[c.slug] = d
      console.log('✓ Amenity Category:', c.name)
      created++
    } else {
      amenityCatDocs[c.slug] = existing.docs[0]
    }
  }

  // 3. Feature Categories
  const featureCategories = [
    { name: 'Interior', slug: 'interior' },
    { name: 'Exterior', slug: 'exterior' },
    { name: 'Technology', slug: 'technology' },
    { name: 'Sustainability', slug: 'sustainability' },
    { name: 'Comfort', slug: 'comfort' },
    { name: 'Luxury', slug: 'luxury' },
  ]
  const featureCatDocs: Record<string, any> = {}
  for (const c of featureCategories) {
    const existing = await payload.find({ collection: 'feature-categories', where: { slug: { equals: c.slug } }, limit: 1 })
    if (!existing.docs[0]) {
      const d = await payload.create({ collection: 'feature-categories', data: { name: c.name, slug: c.slug, isActive: true } })
      featureCatDocs[c.slug] = d
      console.log('✓ Feature Category:', c.name)
      created++
    } else {
      featureCatDocs[c.slug] = existing.docs[0]
    }
  }

  // 4. Property Subtypes (skipped for seed simplicity - optional)
// const propertySubtypes = [
//   { name: 'Villa', slug: 'villa', parentType: 'residential' },
//   { name: 'Apartment', slug: 'apartment', parentType: 'residential' },
//   { name: 'Penthouse', slug: 'penthouse', parentType: 'residential' },
//   { name: 'Townhouse', slug: 'townhouse', parentType: 'residential' },
//   { name: 'Duplex', slug: 'duplex', parentType: 'residential' },
//   { name: 'Office', slug: 'office', parentType: 'commercial' },
//   { name: 'Retail', slug: 'retail', parentType: 'commercial' },
//   { name: 'Land', slug: 'land', parentType: 'land' },
// ]
// for (const st of propertySubtypes) {
//   const existing = await payload.find({ collection: 'property-subtypes', where: { slug: { equals: st.slug } }, limit: 1 })
//   if (!existing.docs[0]) {
//     const parent = await payload.find({ collection: 'property-types', where: { slug: { equals: st.parentType } }, limit: 1 })
//     await payload.create({ collection: 'property-subtypes', data: { name: st.name, slug: st.slug, parentType: parent.docs[0]?.id, isActive: true } })
//     console.log('✓ Property Subtype:', st.name)
//     created++
//   }
// }

  // 5. Utilities
  const utilities = ['Electricity', 'Water', 'Gas', 'Internet', 'Sewage', 'AC', 'Heating', 'Solar', 'Waste Management']
  for (const u of utilities) {
    const existing = await payload.find({ collection: 'utilities', where: { slug: { equals: u.toLowerCase() } }, limit: 1 })
    if (!existing.docs[0]) {
      await payload.create({ collection: 'utilities', data: { name: u, slug: u.toLowerCase(), isActive: true } })
      console.log('✓ Utility:', u)
      created++
    }
  }

  // 6. Document Types
  const documentTypes = [
    { name: 'Title Deed', slug: 'title-deed', description: 'Property title deed document', accessLevel: 'public' },
    { name: 'Building Permit', slug: 'building-permit', description: 'Construction building permit', accessLevel: 'admin' },
    { name: 'Floor Plan', slug: 'floor-plan', description: 'Architectural floor plan', accessLevel: 'public' },
    { name: 'Brochure', slug: 'brochure', description: 'Marketing brochure', accessLevel: 'public' },
    { name: 'Virtual Tour', slug: 'virtual-tour', description: '360 virtual tour link', accessLevel: 'public' },
  ]
  for (const dt of documentTypes) {
    const existing = await payload.find({ collection: 'document-types', where: { slug: { equals: dt.slug } }, limit: 1 })
    if (!existing.docs[0]) {
      await payload.create({ collection: 'document-types', data: { name: dt.name, slug: dt.slug, description: dt.description, accessLevel: dt.accessLevel, isActive: true } })
      console.log('✓ Document Type:', dt.name)
      created++
    }
  }

  console.log(`\n--- Core Taxonomies (${created} created) ---`)

  // 7. Locations
  const governors = [
    { name: 'Muscat Governorate', slug: 'muscat', type: 'governorate', lat: 23.5859, lng: 58.3828 },
    { name: 'Seeb Governorate', slug: 'seeb', type: 'wilayat', lat: 23.6748, lng: 58.2831 },
    { name: 'Bausher Governorate', slug: 'bausher', type: 'wilayat', lat: 23.5800, lng: 58.3500 },
    { name: 'Sohar Governorate', slug: 'sohar', type: 'wilayat', lat: 24.3630, lng: 57.2973 },
    { name: 'Salalah Governorate', slug: 'salalah', type: 'wilayat', lat: 17.0151, lng: 54.0924 },
  ]
  const govDocs: Record<string, any> = {}
  for (const g of governors) {
    const ex = await payload.find({ collection: 'locations', where: { slug: { equals: g.slug } }, limit: 1 })
    if (!ex.docs[0]) {
      const d = await payload.create({ collection: 'locations', data: { name: g.name, slug: g.slug, type: g.type as any, isActive: true, latitude: g.lat, longitude: g.lng } })
      govDocs[g.slug] = d
      console.log('✓ Governorate:', g.name)
      created++
    } else {
      govDocs[g.slug] = ex.docs[0]
    }
  }

  const areas = [
    { name: 'Al Mouj (The Wave)', slug: 'al-mouj', lat: 23.6276, lng: 58.2831, parent: 'muscat', type: 'area' },
    { name: 'Muscat Hills', slug: 'muscat-hills', lat: 23.5786, lng: 58.2986, parent: 'muscat', type: 'area' },
    { name: 'Shatti Al Qurum', slug: 'shati-al-qurum', lat: 23.6007, lng: 58.4655, parent: 'muscat', type: 'area' },
    { name: 'Madinat Al Sultan Qaboos', slug: 'madinat-al-sultan-qaboos', lat: 23.5954, lng: 58.4237, parent: 'muscat', type: 'city' },
    { name: 'Qurum Heights', slug: 'qurum-heights', lat: 23.6180, lng: 58.4890, parent: 'muscat', type: 'area' },
    { name: 'Al Khuwair', slug: 'al-khuwair', lat: 23.5859, lng: 58.4184, parent: 'muscat', type: 'area' },
    { name: 'Azaiba', slug: 'azaiba', lat: 23.5600, lng: 58.4000, parent: 'muscat', type: 'area' },
    { name: 'Sohar City', slug: 'sohar-city', lat: 24.3630, lng: 57.2973, parent: 'sohar', type: 'city' },
    { name: 'Salalah City', slug: 'salalah-city', lat: 17.0151, lng: 54.0924, parent: 'salalah', type: 'city' },
  ]
  for (const a of areas) {
    const ex = await payload.find({ collection: 'locations', where: { slug: { equals: a.slug } }, limit: 1 })
    if (!ex.docs[0]) {
      await payload.create({ collection: 'locations', data: { name: a.name, slug: a.slug, type: a.type as any, parent: govDocs[a.parent]?.id, isActive: true, latitude: a.lat, longitude: a.lng, featured: true } })
      console.log('✓ Area:', a.name)
      created++
    }
  }

  // 8. Property Types
  const propertyTypes = [
    { name: 'Luxury Villa', slug: 'luxury-villa', category: 'residential', icon: 'house', enabled: true },
    { name: 'Apartment', slug: 'apartment', category: 'residential', icon: 'home', enabled: true },
    { name: 'Penthouse', slug: 'penthouse', category: 'residential', icon: 'building', enabled: true },
    { name: 'Townhouse', slug: 'townhouse', category: 'residential', icon: 'house', enabled: true },
    { name: 'Commercial Office', slug: 'commercial-office', category: 'commercial', icon: 'office-building', enabled: true },
    { name: 'Retail Space', slug: 'retail-space', category: 'commercial', icon: 'store', enabled: true },
    { name: 'Residential Land', slug: 'residential-land', category: 'land', icon: 'land', enabled: true },
    { name: 'Commercial Land', slug: 'commercial-land', category: 'land', icon: 'land', enabled: true },
  ]
  const propertyTypeDocs: Record<string, any> = {}
  for (const t of propertyTypes) {
    const existing = await payload.find({ collection: 'property-types', where: { slug: { equals: t.slug } }, limit: 1 })
    if (!existing.docs[0]) {
      const d = await payload.create({ collection: 'property-types', data: { ...t } })
      propertyTypeDocs[t.slug] = d
      console.log('✓ Property Type:', t.name)
      created++
    } else {
      propertyTypeDocs[t.slug] = existing.docs[0]
    }
  }

  // 9. Amenities (with proper categories)
  const amenitiesList = [
    'Private Beach Access', 'Infinity Swimming Pool', 'Fully Equipped Gym', '24/7 Security & Concierge',
    'Marina Berth Available', 'Children Play Area', 'Landscaped Private Garden', 'Smart Home System',
    'Covered Basement Parking', 'Sauna & Steam Room', 'High-Speed Elevators', 'Barbecue Terrace',
    'Community Pool', 'Tennis Court', 'Pet Friendly', 'Close to Schools'
  ]
  // 'smart-home-system' is an amenity, so its category must exist in
  // amenityCatDocs. It previously mapped to 'technology', which is a
  // *feature* category slug — the lookup returned undefined and the row
  // silently landed with no category (and the `|| 'recreation'` fallback
  // never fired, because the key *was* present, just wrong).
  // Values are category SLUGS, not objects. Typing them as
  // `{ name, category }` made `amenityMapping[s].category` compile fine and
  // resolve to `undefined` at runtime, so every row silently got no category.
  const amenityMapping: Record<string, string> = {
    'private-beach-access': 'outdoor', 'infinity-swimming-pool': 'recreation', 'fully-equipped-gym': 'health-wellness',
    '24-7-security-concierge': 'security', 'marina-berth-available': 'outdoor', 'children-play-area': 'recreation',
    'landscaped-private-garden': 'outdoor', 'smart-home-system': 'connectivity', 'covered-basement-parking': 'parking',
    'sauna-steam-room': 'health-wellness', 'high-speed-elevators': 'services', 'barbecue-terrace': 'outdoor',
    'community-pool': 'recreation', 'tennis-court': 'recreation', 'pet-friendly': 'recreation',
    'close-to-schools': 'services',
  }
  // Backfill, don't just insert: an amenity created before its category was
  // assigned keeps its (absent) category forever otherwise, and the frontend
  // badge grouping has nothing to group by. The update is skipped when the
  // row already points at the right category, so this stays idempotent.
  //
  // A `relationship` comes back *populated* (an object) from `payload.find`,
  // not as the bare id — comparing the raw value to `categoryId` is always
  // true, which re-wrote every row on every run. Normalize first.
  for (const n of amenitiesList) {
    const s = n.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    const categoryId = amenityCatDocs[amenityMapping[s]]?.id
    const ex = await payload.find({ collection: 'amenities', where: { slug: { equals: s } }, limit: 1 })
    if (!ex.docs[0]) {
      await payload.create({ collection: 'amenities', data: { name: n, slug: s, isActive: true, category: categoryId } })
      console.log('✓ Amenity:', n)
      created++
    } else if (categoryId && relationshipId((ex.docs[0] as any).category) !== categoryId) {
      await payload.update({ collection: 'amenities', id: ex.docs[0].id, data: { category: categoryId } })
      console.log('↻ Amenity category set:', n)
      updated++
    }
  }

  // 10. Features (with proper categories)
  const featuresList = [
    'Italian Marble Flooring', 'Floor-to-Ceiling Panoramic Windows', 'Private Plunge Pool',
    'Maid Room with En-Suite', 'German Fitted Kitchen Appliances', 'Sea & Marina View Balcony',
    'Walk-in Dressing Suites', 'Ducted Central Air Conditioning', 'Rooftop Entertaining Terrace',
    'Smart Home Automation', 'Underground Parking', 'Central Air Conditioning', 'Double Height Ceilings',
    'Built-in Wardrobes', 'Energy Efficient Windows'
  ]
  // Feature categories are interior/exterior/technology/sustainability/
  // comfort/luxury. The old mapping pointed six entries at *amenity* category
  // slugs ('recreation', 'outdoor', 'services'), so those lookups returned
  // undefined and the features were created with no category at all.
  const featureMapping: Record<string, string> = {
    'italian-marble-flooring': 'interior', 'floor-to-ceiling-panoramic-windows': 'exterior',
    'private-plunge-pool': 'luxury', 'maid-room-with-en-suite': 'comfort', 'german-fitted-kitchen-appliances': 'interior',
    'sea-marina-view-balcony': 'exterior', 'walk-in-dressing-suites': 'interior', 'ducted-central-air-conditioning': 'technology',
    'rooftop-entertaining-terrace': 'exterior', 'smart-home-automation': 'technology', 'underground-parking': 'exterior',
    'central-air-conditioning': 'comfort', 'double-height-ceilings': 'luxury', 'built-in-wardrobes': 'interior',
    'energy-efficient-windows': 'sustainability',
  }
  for (const n of featuresList) {
    const s = n.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    const categoryId = featureCatDocs[featureMapping[s]]?.id
    const ex = await payload.find({ collection: 'features', where: { slug: { equals: s } }, limit: 1 })
    if (!ex.docs[0]) {
      await payload.create({ collection: 'features', data: { name: n, slug: s, isActive: true, category: categoryId } })
      console.log('✓ Feature:', n)
      created++
    } else if (categoryId && relationshipId((ex.docs[0] as any).category) !== categoryId) {
      await payload.update({ collection: 'features', id: ex.docs[0].id, data: { category: categoryId } })
      console.log('↻ Feature category set:', n)
      updated++
    }
  }

  // 11. Developers
  const developers = [
    { name: 'Al Mouj Muscat SAOC', slug: 'al-mouj-muscat', desc: 'Oman premier integrated tourism complex (ITC), delivering world-class oceanfront living.', website: 'https://almouj.com', phone: '+968 2453 4444', email: 'sales@almouj.com' },
    { name: 'Muscat Hills Resort LLC', slug: 'muscat-hills-resort', desc: 'Pioneers of freehold golf community living in the Sultanate.', website: 'https://muscathills.com', phone: '+968 2451 1555', email: 'info@muscathills.com' },
    { name: 'Omran Group', slug: 'omran-group', desc: 'The executive arm of the Sultanate for tourism and master development.', website: 'https://omran.om', phone: '+968 2439 1111', email: 'info@omran.om' },
    { name: 'Diyar Al-Dawlia', slug: 'diyar-al-dawlia', desc: 'Leading Omani real estate developer specializing in residential communities.', website: 'https://diyar.om', phone: '+968 2456 7777', email: 'info@diyar.om' },
    { name: 'Sultan Qaboos Properties', slug: 'sultan-qaboos-properties', desc: 'Trusted developer delivering premium properties in the heart of Muscat.', website: 'https://sqp.om', phone: '+968 2457 8888', email: 'info@sqp.om' },
  ]
  const devDocs: Record<string, any> = {}
  for (const d of developers) {
    const ex = await payload.find({ collection: 'developers', where: { slug: { equals: d.slug } }, limit: 1 })
    if (!ex.docs[0]) {
      const createdDev = await payload.create({ collection: 'developers', data: { ...d, description: d.desc } })
      devDocs[d.slug] = createdDev
      console.log('✓ Developer:', d.name)
      created++
    } else {
      devDocs[d.slug] = ex.docs[0]
    }
  }

  // 12. Projects
  const projects = [
    {
      name: 'Al Mouj Waterfront Residences', slug: 'al-mouj-waterfront-residences',
      developer: devDocs['al-mouj-muscat']?.id, location: govDocs['al-mouj']?.id,
      projectType: 'residential', status: 'active', completionStatus: 'ready', constructionProgress: 100,
      featured: true, ownershipType: 'freehold', startingPrice: 135000, priceRangeMax: 650000,
      totalUnits: 180, availableUnits: 24, description: 'Exclusive marina and beachfront residences.',
      shortDescription: 'Al Mouj Waterfront Residences offers extraordinary lifestyle.',
    },
    {
      name: 'The Links at Muscat Hills', slug: 'the-links-at-muscat-hills',
      developer: devDocs['muscat-hills-resort']?.id, location: govDocs['muscat-hills']?.id,
      projectType: 'mixed_use', status: 'active', completionStatus: 'under_construction', constructionProgress: 85,
      featured: true, ownershipType: 'freehold', startingPrice: 89000, priceRangeMax: 320000,
      totalUnits: 140, availableUnits: 18, description: 'Contemporary golf course apartments and townhomes.',
      shortDescription: 'The Links represents the pinnacle of modern golf community living.',
    },
  ]
  const projDocs: Record<string, any> = {}
  for (const p of projects) {
    const ex = await payload.find({ collection: 'projects', where: { slug: { equals: p.slug } }, limit: 1 })
    if (!ex.docs[0]) {
      const createdProj = await payload.create({ collection: 'projects', data: p })
      projDocs[p.slug] = createdProj
      console.log('✓ Project:', p.name)
      created++
    } else {
      projDocs[p.slug] = ex.docs[0]
    }
  }

  console.log(`\n--- Summary ---`)
  console.log(`Created: ${created} records`)
  console.log(`Category backfills: ${updated}`)
  console.log('--- Seed Complete ---')
  process.exit(0)
}

main().catch(e => { console.error(e); process.exit(1) })