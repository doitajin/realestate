import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import fs from 'fs'
import path from 'path'

const IMG = path.resolve('public/images')
const IMG_FILES = ['hero-villa.png','interior-living.png','interior (1).png','interior (2).png','muscat-skyline.png','villa-detail.png','buildings (1).png','buildings (3).png','buildings (4).png','buildings (6).png','ChatGPT Image Sep 13, 2026, 02_21_04 PM.png','ChatGPT Image Sep 13, 2026, 02_24_33 PM.png','ChatGPT Image Sep 13, 2026, 02_28_10 PM.png','ChatGPT Image Sep 13, 2026, 02_28_54 PM.png','logo (1).png','logo (2).png']

async function main() {
  const payload = await getPayload({ config: await config })
  console.log('--- Oman Seed ---')

  // 1. Super Admin
  let admin = await payload.find({ collection: 'users', where: { email: { equals: 'admin@realestate.om' } }, limit: 1 }).then(r => r.docs[0])
  if (!admin) {
    admin = await payload.create({ collection: 'users', data: { name: 'Site Admin', email: 'admin@realestate.om', password: 'Admin@12345', role: 'super_admin', status: 'active' } })
    console.log('✓ Admin created')
  }

  // 2. Agents
  const agentDefs = [
    { name: 'Ahmed Al-Balushi', email: 'ahmed.balushi@realestate.om', phone: '+968 9123 4567', license: 'RERA-OM-1042', bio: '12+ years specializing in luxury beachfront villas and high-net-worth acquisitions across Muscat and Al Mouj.', specialization: 'Luxury & Investment' },
    { name: 'Fatma Al-Harthi', email: 'fatma.harthi@realestate.om', phone: '+968 9234 5678', license: 'RERA-OM-2190', bio: 'Leading off-plan consultant and investment advisor with deep expertise in high-yield residential communities and luxury penthouses.', specialization: 'Off-Plan & Investment' },
    { name: 'Khalid Al-Rawahi', email: 'khalid.rawahi@realestate.om', phone: '+968 9345 6789', license: 'RERA-OM-3851', bio: 'Commercial property specialist representing Grade-A office towers, retail complexes, and prime development land.', specialization: 'Commercial' },
    { name: 'Youssef Al-Maskari', email: 'youssef.maskari@realestate.om', phone: '+968 9456 7890', license: 'RERA-OM-4412', bio: 'Residential property expert with extensive knowledge of Muscat neighborhoods and first-time buyer guidance.', specialization: 'Residential Sales' },
    { name: 'Aisha Al-Zadjali', email: 'aisha.zadjali@realestate.om', phone: '+968 9567 8901', license: 'RERA-OM-5523', bio: 'Luxury real estate consultant specializing in waterfront properties and expatriate relocation services.', specialization: 'Waterfront & Relocation' },
  ]
  const agents: any[] = []
  for (const a of agentDefs) {
    let user = await payload.find({ collection: 'users', where: { email: { equals: a.email } }, limit: 1 }).then(r => r.docs[0])
    if (!user) user = await payload.create({ collection: 'users', data: { name: a.name, email: a.email, password: 'Agent@12345', role: 'agent', status: 'active', phone: a.phone } })
    let prof = await payload.find({ collection: 'agents', where: { user: { equals: user.id } }, limit: 1 }).then(r => r.docs[0])
    if (!prof) prof = await payload.create({ collection: 'agents', data: { name: a.name, user: user.id, licenseNumber: a.license, phone: a.phone, email: a.email, bio: a.bio, specialization: a.specialization, status: 'active', featured: true } as any })
    agents.push({ user, profile: prof })
    console.log('✓ Agent:', a.name)
  }

  // 3. Media
  const mediaMap: Record<string, any> = {}
  for (const fn of IMG_FILES) {
    const fp = path.join(IMG, fn)
    if (!fs.existsSync(fp)) continue
    let ex = await payload.find({ collection: 'media', where: { filename: { equals: fn } }, limit: 1 }).then(r => r.docs[0])
    if (!ex) {
      const fd = fs.readFileSync(fp)
      ex = await payload.create({ collection: 'media', data: { alt: fn, caption: fn }, file: { data: fd, mimetype: 'image/png', name: fn, size: fs.statSync(fp).size } })
    }
    mediaMap[fn] = ex
  }
  console.log('✓ Media:', Object.keys(mediaMap).length, 'files')

  // 4. Locations
  const govDefs = [{ name: 'Muscat Governorate', slug: 'muscat', lat: 23.5859, lng: 58.3828 }, { name: 'Seeb Governorate', slug: 'seeb', lat: 23.6748, lng: 58.2831 }, { name: 'Bausher Governorate', slug: 'bausher', lat: 23.5800, lng: 58.3500 }, { name: 'Sohar Governorate', slug: 'sohar', lat: 24.3630, lng: 57.2973 }, { name: 'Salalah Governorate', slug: 'salalah', lat: 17.0151, lng: 54.0924 }]
  const govDocs: Record<string, any> = {}
  for (const g of govDefs) {
    let d = await payload.find({ collection: 'locations', where: { slug: { equals: g.slug } }, limit: 1 }).then(r => r.docs[0])
    if (!d) d = await payload.create({ collection: 'locations', data: { name: g.name, type: 'governorate', slug: g.slug, isActive: true, latitude: g.lat, longitude: g.lng } })
    govDocs[g.slug] = d
    console.log('✓ Governorate:', g.name)
  }

  const areaDefs = [
    { name: 'Al Mouj (The Wave)', slug: 'al-mouj', lat: 23.6276, lng: 58.2831, parent: 'muscat', type: 'area' },
    { name: 'Muscat Hills', slug: 'muscat-hills', lat: 23.5786, lng: 58.2986, parent: 'muscat', type: 'area' },
    { name: 'Shatti Al Qurum', slug: 'shati-al-qurum', lat: 23.6007, lng: 58.4655, parent: 'muscat', type: 'area' },
    { name: 'Madinat Al Sultan Qaboos', slug: 'madinat-al-sultan-qaboos', lat: 23.5954, lng: 58.4237, parent: 'muscat', type: 'area' },
    { name: 'Qurum Heights', slug: 'qurum-heights', lat: 23.6180, lng: 58.4890, parent: 'muscat', type: 'area' },
    { name: 'Al Khuwair', slug: 'al-khuwair', lat: 23.5859, lng: 58.4184, parent: 'muscat', type: 'area' },
    { name: 'Azaiba', slug: 'azaiba', lat: 23.5600, lng: 58.4000, parent: 'muscat', type: 'area' },
    { name: 'Ghubrah', slug: 'ghubrah', lat: 23.5700, lng: 58.4100, parent: 'muscat', type: 'area' },
    { name: 'Bawshar', slug: 'bawshar', lat: 23.6300, lng: 58.3500, parent: 'muscat', type: 'area' },
    { name: 'Sohar', slug: 'sohar-area', lat: 24.3630, lng: 57.2973, parent: 'sohar', type: 'city' },
    { name: 'Salalah', slug: 'salalah-area', lat: 17.0151, lng: 54.0924, parent: 'salalah', type: 'city' },
  ]
  const areaDocs: Record<string, any> = {}
  for (const a of areaDefs) {
    let d = await payload.find({ collection: 'locations', where: { slug: { equals: a.slug } }, limit: 1 }).then(r => r.docs[0])
    if (!d) d = await payload.create({ collection: 'locations', data: { name: a.name, type: a.type, slug: a.slug, parent: govDocs[a.parent]?.id, isActive: true, latitude: a.lat, longitude: a.lng, featured: true } })
    areaDocs[a.slug] = d
    console.log('✓ Area:', a.name)
  }

  // 5. Property Types
  const typeDocs: Record<string, any> = {}
  for (const t of [{ name: 'Luxury Villa', slug: 'luxury-villa', cat: 'residential' }, { name: 'Apartment', slug: 'apartment', cat: 'residential' }, { name: 'Penthouse', slug: 'penthouse', cat: 'residential' }, { name: 'Townhouse', slug: 'townhouse', cat: 'residential' }, { name: 'Commercial Office', slug: 'commercial-office', cat: 'commercial' }, { name: 'Retail Space', slug: 'retail-space', cat: 'commercial' }, { name: 'Residential Land', slug: 'residential-land', cat: 'land' }, { name: 'Commercial Land', slug: 'commercial-land', cat: 'land' }]) {
    let d = await payload.find({ collection: 'property-types', where: { slug: { equals: t.slug } }, limit: 1 }).then(r => r.docs[0])
    if (!d) d = await payload.create({ collection: 'property-types', data: { ...t, enabled: true } as any })
    typeDocs[t.slug] = d
    console.log('✓ Property Type:', t.name)
  }

  // 6. Amenities & Features
  const amenityNames = ['Private Beach Access','Infinity Swimming Pool','Fully Equipped Gym','24/7 Security & Concierge','Marina Berth Available','Children Play Area','Landscaped Private Garden','Smart Home System','Covered Basement Parking','Sauna & Steam Room','High-Speed Elevators','Barbecue Terrace','Community Pool','Tennis Court','Pet Friendly','Close to Schools']
  const amenityDocs: any[] = []
  for (const n of amenityNames) {
    const s = n.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    let d = await payload.find({ collection: 'amenities', where: { slug: { equals: s } }, limit: 1 }).then(r => r.docs[0])
    if (!d) d = await payload.create({ collection: 'amenities', data: { name: n, slug: s, isActive: true } })
    amenityDocs.push(d)
  }
  const featureNames = ['Italian Marble Flooring','Floor-to-Ceiling Panoramic Windows','Private Plunge Pool','Maid Room with En-Suite','German Fitted Kitchen Appliances','Sea & Marina View Balcony','Walk-in Dressing Suites','Ducted Central Air Conditioning','Rooftop Entertaining Terrace','Smart Home Automation','Underground Parking','Central Air Conditioning','Double Height Ceilings','Built-in Wardrobes','Energy Efficient Windows']
  const featureDocs: any[] = []
  for (const n of featureNames) {
    const s = n.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    let d = await payload.find({ collection: 'features', where: { slug: { equals: s } }, limit: 1 }).then(r => r.docs[0])
    if (!d) d = await payload.create({ collection: 'features', data: { name: n, slug: s, isActive: true } })
    featureDocs.push(d)
  }
  console.log('✓ Amenities:', amenityDocs.length, '| Features:', featureDocs.length)

  // 7. Developers
  const devDocs: Record<string, any> = {}
  for (const d of [{ name: 'Al Mouj Muscat SAOC', slug: 'al-mouj-muscat', desc: 'Oman premier integrated tourism complex (ITC), delivering world-class oceanfront living.', website: 'https://almouj.com', phone: '+968 2453 4444', email: 'sales@almouj.com', logo: mediaMap['hero-villa.png']?.id }, { name: 'Muscat Hills Resort LLC', slug: 'muscat-hills-resort', desc: 'Pioneers of freehold golf community living in the Sultanate.', website: 'https://muscathills.com', phone: '+968 2451 1555', email: 'info@muscathills.com', logo: mediaMap['villa-detail.png']?.id }, { name: 'Omran Group', slug: 'omran-group', desc: 'The executive arm of the Sultanate for tourism and master development.', website: 'https://omran.om', phone: '+968 2439 1111', email: 'info@omran.om', logo: mediaMap['muscat-skyline.png']?.id }, { name: 'Diyar Al-Dawlia', slug: 'diyar-al-dawlia', desc: 'Leading Omani real estate developer specializing in residential communities.', website: 'https://diyar.om', phone: '+968 2456 7777', email: 'info@diyar.om', logo: mediaMap['buildings (1).png']?.id }, { name: 'Sultan Qaboos Properties', slug: 'sultan-qaboos-properties', desc: 'Trusted developer delivering premium properties in the heart of Muscat.', website: 'https://sqp.om', phone: '+968 2457 8888', email: 'info@sqp.om', logo: mediaMap['buildings (3).png']?.id }]) {
    let ex = await payload.find({ collection: 'developers', where: { slug: { equals: d.slug } }, limit: 1 }).then(r => r.docs[0])
    if (!ex) ex = await payload.create({ collection: 'developers', data: d })
    devDocs[d.slug] = ex
    console.log('✓ Developer:', d.name)
  }

  // 8. Projects
  const projDocs: Record<string, any> = {}
  for (const p of [
    { name: 'Al Mouj Waterfront Residences', slug: 'al-mouj-waterfront-residences', developer: devDocs['al-mouj-muscat']?.id, location: areaDocs['al-mouj']?.id, projectType: 'residential', shortDescription: 'Exclusive marina and beachfront residences.', description: 'Al Mouj Waterfront Residences offers extraordinary lifestyle in the heart of Muscat with private beach access, 400-berth marina, retail boulevards, and fine dining.', startingPrice: 135000, priceRangeMax: 650000, totalUnits: 180, availableUnits: 24, status: 'active', completionStatus: 'ready', constructionProgress: 100, featured: true, ownershipType: 'freehold', latitude: 23.6276, longitude: 58.2831, heroImage: mediaMap['hero-villa.png']?.id, gallery: [mediaMap['hero-villa.png']?.id, mediaMap['interior-living.png']?.id, mediaMap['muscat-skyline.png']?.id, mediaMap['buildings (1).png']?.id].filter(Boolean), customHighlights: [{ title: '400-Berth Marina', description: 'World-class marina yacht club' }, { title: 'Championship Golf', description: 'Greg Norman designed 18-hole course' }, { title: 'Private Beachfront', description: 'Kilometers of pristine coastline' }] },
    { name: 'The Links at Muscat Hills', slug: 'the-links-at-muscat-hills', developer: devDocs['muscat-hills-resort']?.id, location: areaDocs['muscat-hills']?.id, projectType: 'mixed_use', shortDescription: 'Contemporary golf course apartments and townhomes.', description: 'The Links represents the pinnacle of modern golf community living in Muscat with infinity pools and smart home residences.', startingPrice: 89000, priceRangeMax: 320000, totalUnits: 140, availableUnits: 18, status: 'active', completionStatus: 'under_construction', constructionProgress: 85, featured: true, ownershipType: 'freehold', latitude: 23.5786, longitude: 58.2986, heroImage: mediaMap['villa-detail.png']?.id, gallery: [mediaMap['villa-detail.png']?.id, mediaMap['interior-living.png']?.id, mediaMap['hero-villa.png']?.id, mediaMap['buildings (3).png']?.id].filter(Boolean), customHighlights: [{ title: 'Golf Course Fairway Views', description: 'Unobstructed green views' }, { title: 'Smart Home Automation', description: 'Integrated climate and lighting control' }, { title: 'Infinity Lap Pool', description: 'Temperature controlled resort pool' }] },
    { name: 'Diyar Al-Jazeera Residences', slug: 'diyar-al-jazeera-residences', developer: devDocs['diyar-al-dawlia']?.id, location: areaDocs['azaiba']?.id, projectType: 'residential', shortDescription: 'Family-friendly residential community in Muscat.', description: 'Diyar Al-Jazeera offers affordable luxury living for Omani families with spacious apartments and green parks.', startingPrice: 45000, priceRangeMax: 120000, totalUnits: 200, availableUnits: 42, status: 'active', completionStatus: 'ready', constructionProgress: 100, featured: false, ownershipType: 'freehold', latitude: 23.5600, longitude: 58.4000, heroImage: mediaMap['buildings (4).png']?.id, gallery: [mediaMap['buildings (4).png']?.id, mediaMap['buildings (6).png']?.id, mediaMap['buildings (1).png']?.id].filter(Boolean), customHighlights: [{ title: 'Community Parks', description: 'Lush landscaped gardens' }, { title: 'Schools Nearby', description: 'Walking distance to top schools' }, { title: 'Retail Boulevard', description: 'Shops and dining at your doorstep' }] },
    { name: 'Sultan Qaboos Commercial Tower', slug: 'sultan-qaboos-commercial-tower', developer: devDocs['sultan-qaboos-properties']?.id, location: areaDocs['al-khuwair']?.id, projectType: 'commercial', shortDescription: 'Premium Grade-A office tower in Al Khuwair.', description: 'A landmark 25-storey commercial tower offering world-class office spaces with state-of-the-art facilities andprime Al Khuwair location.', startingPrice: 200000, priceRangeMax: 800000, totalUnits: 80, availableUnits: 12, status: 'active', completionStatus: 'ready', constructionProgress: 100, featured: false, ownershipType: 'leasehold', latitude: 23.5859, longitude: 58.4184, heroImage: mediaMap['muscat-skyline.png']?.id, gallery: [mediaMap['muscat-skyline.png']?.id, mediaMap['buildings (3).png']?.id, mediaMap['buildings (1).png']?.id].filter(Boolean), customHighlights: [{ title: 'Prime Location', description: 'Heart of Al Khuwair business district' }, { title: 'Grade-A Specs', description: 'Premium finishes and infrastructure' }, { title: 'Ample Parking', description: 'Multi-level basement parking' }] },
  ]) {
    let ex = await payload.find({ collection: 'projects', where: { slug: { equals: p.slug } }, limit: 1 }).then(r => r.docs[0])
    if (!ex) ex = await payload.create({ collection: 'projects', data: { ...p, addressLine: p.name } as any })
    projDocs[p.slug] = ex
    console.log('✓ Project:', p.name)
  }

  // 9. Properties
  const propDefs = [
    { title: 'Ultra-Luxury 5-Bedroom Beachfront Villa in Al Mouj', slug: 'ultra-luxury-5-bed-beachfront-villa-al-mouj', purpose: 'sale', category: 'residential', propertyType: typeDocs['luxury-villa']?.id, listingCategory: 'premium', price: 580000, priceType: 'negotiable', bedrooms: 5, bathrooms: 6, plotArea: 620, furnishing: 'fully_furnished', orientation: 'north_east', viewType: ['sea', 'garden', 'pool'], yearBuilt: 2024, buildingCondition: 'excellent', status: 'ready', constructionQuality: 'luxury', location: areaDocs['al-mouj']?.id, project: projDocs['al-mouj-waterfront-residences']?.id, developer: devDocs['al-mouj-muscat']?.id, agentAssignments: [{ agent: agents[0].user.id, assignmentType: 'primary', isPrimary: true }], featured: true, serviceCharge: 1800, maintenanceFee: 1200, latitude: 23.6276, longitude: 58.2831, shortDescription: 'Magnificent 5-bedroom beachfront villa with ocean panoramas and private infinity pool.', description: 'An architectural tour de force in Oman most prestigious address. Featuring double-height ceilings, floor-to-ceiling Schuco glass, private elevator, and bespoke marble finishes.', propertyMedia: [ { media: mediaMap['hero-villa.png']?.id, isPrimary: true, sortOrder: 0 }, { media: mediaMap['interior-living.png']?.id, sortOrder: 1 }, { media: mediaMap['villa-detail.png']?.id, sortOrder: 2 }, { media: mediaMap['muscat-skyline.png']?.id, sortOrder: 3 } ].filter(m => m.media), amenities: amenityDocs.slice(0, 8).map(a => a.id), features: featureDocs.slice(0, 7).map(f => f.id) },
    { title: 'Golf Course View Penthouse at Muscat Hills', slug: 'golf-course-view-penthouse-muscat-hills', purpose: 'sale', category: 'residential', propertyType: typeDocs['penthouse']?.id, listingCategory: 'featured', price: 245000, priceType: 'negotiable', bedrooms: 3, bathrooms: 4, plotArea: 310, furnishing: 'semi_furnished', orientation: 'north', viewType: ['mountain', 'garden', 'pool'], yearBuilt: 2023, buildingCondition: 'excellent', status: 'ready', constructionQuality: 'luxury', location: areaDocs['muscat-hills']?.id, project: projDocs['the-links-at-muscat-hills']?.id, developer: devDocs['muscat-hills-resort']?.id, agentAssignments: [{ agent: agents[1].user.id, assignmentType: 'primary', isPrimary: true }], featured: true, serviceCharge: 1100, latitude: 23.5786, longitude: 58.2986, shortDescription: 'Spectacular top-floor penthouse with wrap-around terrace overlooking the golf course.', description: 'Refined elevated living at Muscat Hills. Features private key-card elevator access, floor-to-ceiling glass, and a vast rooftop entertaining deck.', propertyMedia: [ { media: mediaMap['villa-detail.png']?.id, isPrimary: true, sortOrder: 0 }, { media: mediaMap['interior-living.png']?.id, sortOrder: 1 }, { media: mediaMap['hero-villa.png']?.id, sortOrder: 2 } ].filter(m => m.media), amenities: amenityDocs.slice(2, 9).map(a => a.id), features: featureDocs.slice(1, 8).map(f => f.id) },
    { title: 'Modern 2-Bedroom Marina View Apartment', slug: 'modern-2-bed-marina-view-apartment', purpose: 'rent', pricePeriod: 'monthly', category: 'residential', propertyType: typeDocs['apartment']?.id, listingCategory: 'standard', price: 850, depositAmount: 850, bedrooms: 2, bathrooms: 3, builtUpArea: 145, furnishing: 'fully_furnished', orientation: 'north_west', viewType: ['sea', 'community'], yearBuilt: 2022, location: areaDocs['al-mouj']?.id, project: projDocs['al-mouj-waterfront-residences']?.id, developer: devDocs['al-mouj-muscat']?.id, agentAssignments: [{ agent: agents[0].user.id, assignmentType: 'primary', isPrimary: true }], featured: true, latitude: 23.6276, longitude: 58.2831, shortDescription: 'Chic fully furnished 2-bedroom apartment overlooking the marina yacht basin.', description: 'Turn-key waterfront luxury living with bespoke furniture, fully fitted kitchen with Bosch appliances, and smart climate controls.', propertyMedia: [ { media: mediaMap['interior-living.png']?.id, isPrimary: true, sortOrder: 0 }, { media: mediaMap['muscat-skyline.png']?.id, sortOrder: 1 } ].filter(m => m.media), amenities: amenityDocs.slice(0, 6).map(a => a.id), features: featureDocs.slice(0, 5).map(f => f.id) },
    { title: 'Executive 4-Bedroom Townhouse in Shatti Al Qurum', slug: 'executive-4-bed-townhouse-shatti-al-qurum', purpose: 'sale', category: 'residential', propertyType: typeDocs['townhouse']?.id, listingCategory: 'featured', price: 310000, priceType: 'fixed', bedrooms: 4, bathrooms: 5, builtUpArea: 380, furnishing: 'unfurnished', orientation: 'north', viewType: ['city', 'garden'], yearBuilt: 2023, buildingCondition: 'excellent', location: areaDocs['shati-al-qurum']?.id, agentAssignments: [{ agent: agents[1].user.id, assignmentType: 'primary', isPrimary: true }], featured: false, latitude: 23.6007, longitude: 58.4655, shortDescription: 'Contemporary 4-bedroom family townhouse near Shatti Beach and Royal Opera House.', description: 'In the prime diplomatic district, this townhouse offers generous proportions across three levels with private garden patio and rooftop sunset terrace.', propertyMedia: [ { media: mediaMap['hero-villa.png']?.id, isPrimary: true, sortOrder: 0 }, { media: mediaMap['interior-living.png']?.id, sortOrder: 1 } ].filter(m => m.media), amenities: amenityDocs.slice(1, 6).map(a => a.id), features: featureDocs.slice(0, 6).map(f => f.id) },
    { title: 'Grade-A Fitted Commercial Office in Al Khuwair', slug: 'grade-a-fitted-commercial-office-al-khuwair', purpose: 'rent', pricePeriod: 'monthly', category: 'commercial', propertyType: typeDocs['commercial-office']?.id, listingCategory: 'standard', price: 1400, depositAmount: 2800, bathrooms: 2, parkingSpaces: 4, builtUpArea: 220, furnishing: 'fully_furnished', orientation: 'east', viewType: ['city'], yearBuilt: 2021, location: areaDocs['al-khuwair']?.id, agentAssignments: [{ agent: agents[2].user.id, assignmentType: 'primary', isPrimary: true }], featured: false, latitude: 23.5859, longitude: 58.4184, shortDescription: 'Turn-key Grade-A fitted office with meeting rooms, executive cabins, and fiber connectivity.', description: 'Ideal corporate headquarters in Al Khuwair. Includes reception, 12-seat boardroom, 4 private cabins, open-plan work floor, and server room.', propertyMedia: [ { media: mediaMap['muscat-skyline.png']?.id, isPrimary: true, sortOrder: 0 }, { media: mediaMap['interior-living.png']?.id, sortOrder: 1 } ].filter(m => m.media), amenities: [amenityDocs[3]?.id, amenityDocs[8]?.id, amenityDocs[10]?.id].filter(Boolean), features: [featureDocs[0]?.id, featureDocs[1]?.id, featureDocs[7]?.id].filter(Boolean) },
    { title: 'Prime Residential Villa Plot in Qurum Heights', slug: 'prime-residential-villa-plot-qurum-heights', purpose: 'sale', category: 'land', propertyType: typeDocs['residential-land']?.id, listingCategory: 'standard', price: 145000, priceType: 'negotiable', plotArea: 650, orientation: 'north_east', viewType: ['sea', 'city'], location: areaDocs['qurum-heights']?.id, agentAssignments: [{ agent: agents[2].user.id, assignmentType: 'primary', isPrimary: true }], featured: false, latitude: 23.6180, longitude: 58.4890, shortDescription: 'Rare elevated residential plot with panoramic sea views, approved for a 3-storey villa.', description: 'A remarkable building opportunity on the Qurum Heights ridge. Complete with municipal approvals, road access, three-phase power, and water connections.', propertyMedia: [ { media: mediaMap['muscat-skyline.png']?.id, isPrimary: true, sortOrder: 0 } ].filter(m => m.media), amenities: [amenityDocs[2]?.id, amenityDocs[6]?.id].filter(Boolean), features: [featureDocs[0]?.id, featureDocs[13]?.id].filter(Boolean) },
    { title: 'Luxury 3-Bedroom Apartment in Salalah', slug: 'luxury-3-bed-apartment-salalah', purpose: 'sale', category: 'residential', propertyType: typeDocs['apartment']?.id, listingCategory: 'standard', price: 95000, priceType: 'fixed', bedrooms: 3, bathrooms: 3, builtUpArea: 180, furnishing: 'semi_furnished', orientation: 'south', viewType: ['sea', 'garden'], yearBuilt: 2023, location: areaDocs['salalah-area']?.id, agentAssignments: [{ agent: agents[3].user.id, assignmentType: 'primary', isPrimary: true }], featured: false, latitude: 17.0151, longitude: 54.0924, shortDescription: 'Beautiful 3-bedroom apartment with sea views in Salalah near Khareef attractions.', description: 'Spacious 3-bedroom apartment with stunning sea views, minutes from Khareef waterfalls, frankincense farms, and pristine beaches. Perfect for year-round living or investment.', propertyMedia: [ { media: mediaMap['buildings (4).png']?.id, isPrimary: true, sortOrder: 0 }, { media: mediaMap['buildings (6).png']?.id, sortOrder: 1 } ].filter(m => m.media), amenities: [amenityDocs[0]?.id, amenityDocs[1]?.id, amenityDocs[15]?.id].filter(Boolean), features: [featureDocs[0]?.id, featureDocs[14]?.id].filter(Boolean) },
  ]
  for (const p of propDefs) {
    const data = { ...p, status: 'published', visibility: 'public', currency: 'OMR' } as any
    let ex = await payload.find({ collection: 'properties', where: { slug: { equals: p.slug } }, limit: 1 }).then(r => r.docs[0])
    if (!ex) {
      await payload.create({ collection: 'properties', data })
      console.log('✓ Property:', p.title)
    } else {
      await payload.update({ collection: 'properties', id: ex.id, data })
      console.log('✓ Property updated:', p.title)
    }
  }

  console.log('--- Oman Seed Complete ---')
  process.exit(0)
}
main().catch(e => { console.error(e); process.exit(1) })
