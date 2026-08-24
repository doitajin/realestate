import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import fs from 'fs'
import path from 'path'

const watchdog = setTimeout(() => {
  console.error('Seed timed out.')
  process.exit(1)
}, 180000)

async function seedRich() {
  const payload = await getPayload({ config: await config })
  console.log('=== Starting Rich Seed ===')

  // 1. Super Admin
  const adminEmail = 'admin@realestate.om'
  let admin = await payload.find({ collection: 'users', where: { email: { equals: adminEmail } }, limit: 1 }).then(r => r.docs[0])
  if (!admin) {
    admin = await payload.create({
      collection: 'users',
      data: { name: 'Executive Admin', email: adminEmail, password: 'Admin@12345', role: 'super_admin', status: 'active', phone: '+968 9000 0001' },
    })
    console.log('✓ Created Super Admin:', adminEmail)
  }

  // 2. Specialized Agents
  const agentDefs = [
    {
      name: 'Ahmed Al-Balushi',
      email: 'ahmed.balushi@realestate.om',
      phone: '+968 9123 4567',
      bio: 'Over 12 years of experience specializing in ultra-luxury beachfront villas, private estates, and high-net-worth acquisitions across Muscat and Al Mouj.',
      license: 'RERA-OM-1042',
    },
    {
      name: 'Fatma Al-Harthi',
      email: 'fatma.harthi@realestate.om',
      phone: '+968 9234 5678',
      bio: 'Leading off-plan consultant and investment advisor with deep expertise in high-yield residential communities, golf view developments, and luxury penthouses.',
      license: 'RERA-OM-2190',
    },
    {
      name: 'Khalid Al-Rawahi',
      email: 'khalid.rawahi@realestate.om',
      phone: '+968 9345 6789',
      bio: 'Commercial property specialist representing Grade-A office towers, retail complexes, and prime development land in the Sultanate.',
      license: 'RERA-OM-3851',
    },
  ]

  const agents: any[] = []
  for (const a of agentDefs) {
    let user = await payload.find({ collection: 'users', where: { email: { equals: a.email } }, limit: 1 }).then(r => r.docs[0])
    if (!user) {
      user = await payload.create({
        collection: 'users',
        data: { name: a.name, email: a.email, password: 'Agent@12345', role: 'agent', status: 'active', phone: a.phone },
      })
    }

    let profile = await payload.find({ collection: 'agents', where: { user: { equals: user.id } }, limit: 1 }).then(r => r.docs[0])
    if (!profile) {
      profile = await payload.create({
        collection: 'agents',
        data: {
          name: a.name,
          user: user.id,
          licenseNumber: a.license,
          phone: a.phone,
          email: a.email,
          bio: a.bio,
          specialization: 'Luxury & Investment',
          status: 'active',
          featured: true,
        } as any,
      })
    }
    agents.push({ user, profile })
    console.log(`✓ Registered Agent: ${a.name}`)
  }

  // 3. Customer Test User
  const customerEmail = 'customer@realestate.om'
  let customer = await payload.find({ collection: 'users', where: { email: { equals: customerEmail } }, limit: 1 }).then(r => r.docs[0])
  if (!customer) {
    customer = await payload.create({
      collection: 'users',
      data: { name: 'Tariq Al-Said', email: customerEmail, password: 'Customer@12345', role: 'customer', status: 'active', phone: '+968 9876 5432' },
    })
    console.log('✓ Created Test Customer:', customerEmail)
  }

  // 4. Media Uploads from public/images
  const mediaMap: Record<string, any> = {}
  const imageFiles = ['hero-villa.png', 'interior-living.png', 'muscat-skyline.png', 'villa-detail.png']
  for (const fileName of imageFiles) {
    const filePath = path.resolve(`public/images/${fileName}`)
    if (fs.existsSync(filePath)) {
      let existing = await payload.find({ collection: 'media', where: { filename: { equals: fileName } }, limit: 1 }).then(r => r.docs[0])
      if (!existing) {
        try {
          const fileData = fs.readFileSync(filePath)
          existing = await payload.create({
            collection: 'media',
            data: { alt: fileName.replace(/[-.]/g, ' ') },
            file: {
              data: fileData,
              mimetype: 'image/png',
              name: fileName,
              size: fs.statSync(filePath).size,
            },
          })
        } catch (e) {
          console.warn('Could not upload media:', fileName, e)
        }
      }
      if (existing) mediaMap[fileName] = existing
    }
  }
  console.log(`✓ Media assets ready: ${Object.keys(mediaMap).length} files`)

  // 5. Hierarchical Locations
  let governorate = await payload.find({ collection: 'locations', where: { slug: { equals: 'muscat' } }, limit: 1 }).then(r => r.docs[0])
  if (!governorate) {
    governorate = await payload.create({ collection: 'locations', data: { name: 'Muscat Governorate', type: 'governorate', slug: 'muscat', isActive: true } })
  }

  const areaDefs = [
    { name: 'Al Mouj (The Wave)', slug: 'al-mouj', lat: 23.6276, lng: 58.2831, desc: 'Oman premiere integrated waterfront community featuring a 400-berth marina, private beach, and championship golf course.' },
    { name: 'Muscat Hills', slug: 'muscat-hills', lat: 23.5786, lng: 58.2986, desc: 'Exclusive residential master development centered around a PGA-standard 18-hole golf course.' },
    { name: 'Shatti Al Qurum', slug: 'shati-al-qurum', lat: 23.6007, lng: 58.4655, desc: 'Prestigious diplomatic and embassy quarter offering serene palm-lined beaches and luxury villas.' },
    { name: 'Madinat Al Sultan Qaboos (MQ)', slug: 'madinat-al-sultan-qaboos', lat: 23.5954, lng: 58.4237, desc: 'Centrally located high-end residential neighborhood renowned for foreign embassies, gardens, and cafes.' },
    { name: 'Qurum Heights', slug: 'qurum-heights', lat: 23.6180, lng: 58.4890, desc: 'Elevated luxury enclave overlooking the Gulf of Oman and the vibrant city skyline.' },
    { name: 'Al Khuwair', slug: 'al-khuwair', lat: 23.5859, lng: 58.4184, desc: 'Vibrant commercial, retail, and hospitality hub in central Muscat.' },
  ]

  const areas: Record<string, any> = {}
  for (const a of areaDefs) {
    let loc = await payload.find({ collection: 'locations', where: { slug: { equals: a.slug } }, limit: 1 }).then(r => r.docs[0])
    if (!loc) {
      loc = await payload.create({
        collection: 'locations',
        data: {
          name: a.name,
          type: 'area',
          slug: a.slug,
          parent: governorate.id,
          isActive: true,
          latitude: a.lat,
          longitude: a.lng,
          description: a.desc,
          featured: true,
        },
      })
    }
    areas[a.slug] = loc
  }
  console.log('✓ Locations seeded')

  // 6. Property Types
  const typeDefs = [
    { name: 'Luxury Villa', slug: 'luxury-villa', category: 'residential' },
    { name: 'Apartment', slug: 'apartment', category: 'residential' },
    { name: 'Penthouse', slug: 'penthouse', category: 'residential' },
    { name: 'Townhouse', slug: 'townhouse', category: 'residential' },
    { name: 'Commercial Office', slug: 'commercial-office', category: 'commercial' },
    { name: 'Residential Land', slug: 'residential-land', category: 'land' },
  ]
  const types: Record<string, any> = {}
  for (const t of typeDefs) {
    let tp = await payload.find({ collection: 'property-types', where: { slug: { equals: t.slug } }, limit: 1 }).then(r => r.docs[0])
    if (!tp) {
      tp = await payload.create({ collection: 'property-types', data: { ...t, enabled: true } as any })
    }
    types[t.slug] = tp
  }

  // 7. Amenities & Features
  const amenityDefs = [
    'Private Beach Access', 'Infinity Swimming Pool', 'Fully Equipped Gym', '24/7 Security & Concierge',
    'Marina Berth Available', 'Children Play Area', 'Landscaped Private Garden', 'Smart Home System',
    'Covered Basement Parking', 'Sauna & Steam Room', 'High-Speed Elevators', 'Barbecue Terrace'
  ]
  const amenitiesList: any[] = []
  for (const name of amenityDefs) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    let am = await payload.find({ collection: 'amenities', where: { slug: { equals: slug } }, limit: 1 }).then(r => r.docs[0])
    if (!am) {
      am = await payload.create({ collection: 'amenities', data: { name, slug, isActive: true } })
    }
    amenitiesList.push(am)
  }

  const featureDefs = [
    'Italian Marble Flooring', 'Floor-to-Ceiling Panoramic Windows', 'Private Plunge Pool',
    'Maid Room with En-Suite', 'German Fitted Kitchen Appliances', 'Sea & Marina View Balcony',
    'Walk-in Dressing Suites', 'Ducted Central Air Conditioning', 'Rooftop Entertaining Terrace'
  ]
  const featuresList: any[] = []
  for (const name of featureDefs) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    let ft = await payload.find({ collection: 'features', where: { slug: { equals: slug } }, limit: 1 }).then(r => r.docs[0])
    if (!ft) {
      ft = await payload.create({ collection: 'features', data: { name, slug, isActive: true } })
    }
    featuresList.push(ft)
  }
  console.log('✓ Amenities & Features seeded')

  // 8. Developers
  const devDefs = [
    {
      name: 'Al Mouj Muscat SAOC',
      slug: 'al-mouj-muscat',
      description: 'Oman premier integrated tourism complex (ITC), a joint venture delivering world-class oceanfront living, luxury marina residences, and championship golf courses.',
      website: 'https://almouj.com',
      phone: '+968 2453 4444',
      email: 'sales@almouj.com',
      logo: mediaMap['hero-villa.png']?.id,
    },
    {
      name: 'Muscat Hills Resort LLC',
      slug: 'muscat-hills-resort',
      description: 'Pioneers of freehold golf community living in the Sultanate, crafting bespoke luxury residences surrounded by rolling greens and mountain vistas.',
      website: 'https://muscathills.com',
      phone: '+968 2451 1555',
      email: 'info@muscathills.com',
      logo: mediaMap['villa-detail.png']?.id,
    },
    {
      name: 'Omran Group',
      slug: 'omran-group',
      description: 'The executive arm of the Sultanate for tourism and master development, creating iconic destinations, sustainable resorts, and hospitality real estate.',
      website: 'https://omran.om',
      phone: '+968 2439 1111',
      email: 'info@omran.om',
      logo: mediaMap['muscat-skyline.png']?.id,
    },
  ]
  const devs: Record<string, any> = {}
  for (const d of devDefs) {
    let dev = await payload.find({ collection: 'developers', where: { slug: { equals: d.slug } }, limit: 1 }).then(r => r.docs[0])
    if (!dev) {
      dev = await payload.create({ collection: 'developers', data: d })
    }
    devs[d.slug] = dev
  }
  console.log('✓ Developers seeded')

  // 9. Master Projects
  const projectDefs = [
    {
      name: 'Al Mouj Waterfront Residences',
      slug: 'al-mouj-waterfront-residences',
      developer: devs['al-mouj-muscat']?.id,
      location: areas['al-mouj']?.id,
      projectType: 'residential',
      shortDescription: 'Exclusive marina and beachfront residences in Oman premier luxury destination.',
      description: 'Al Mouj Waterfront Residences offers an extraordinary lifestyle in the heart of Muscat. Featuring direct private beach access, a 400-berth marina, retail boulevards, and fine dining. Each residence is crafted with floor-to-ceiling glass, Italian finishes, and expansive sea-facing terraces.',
      startingPrice: 135000,
      priceRangeMax: 650000,
      totalUnits: 180,
      availableUnits: 24,
      status: 'active',
      completionStatus: 'ready',
      expectedCompletionDate: 'Ready for Handover',
      constructionProgress: 100,
      featured: true,
      ownershipType: 'freehold',
      heroImage: mediaMap['hero-villa.png']?.id,
      gallery: [mediaMap['interior-living.png']?.id, mediaMap['muscat-skyline.png']?.id, mediaMap['villa-detail.png']?.id].filter(Boolean),
      latitude: 23.6276,
      longitude: 58.2831,
      addressLine: 'Al Mouj Marina Boulevard, Seeb, Muscat, Oman',
      customHighlights: [
        { title: '400-Berth Marina', icon: 'water', description: 'World-class marina yacht club at your doorstep' },
        { title: 'Championship Golf', icon: 'tree', description: 'Greg Norman designed 18-hole golf course' },
        { title: 'Private Beachfront', icon: 'water', description: 'Kilometers of pristine private coastline' },
        { title: '24/7 Gated Security', icon: 'shield', description: 'Manned access gates and concierge services' },
      ],
      milestones: [
        { title: 'Groundbreaking & Marine Works', status: 'completed', timeframe: 'Q1 2023', description: 'Deep water piling and marina basin expansion' },
        { title: 'Structural Superstructure', status: 'completed', timeframe: 'Q4 2024', description: 'Full concrete framework and panoramic glass installation' },
        { title: 'Interior Finishing & Handover', status: 'completed', timeframe: 'Q1 2025', description: 'Final luxury snagging, testing and title deed handover' },
      ],
    },
    {
      name: 'The Links at Muscat Hills',
      slug: 'the-links-at-muscat-hills',
      developer: devs['muscat-hills-resort']?.id,
      location: areas['muscat-hills']?.id,
      projectType: 'mixed_use',
      shortDescription: 'Contemporary golf course apartments and townhomes adjacent to the green fairways.',
      description: 'The Links represents the pinnacle of modern golf community living in Muscat. Surrounded by green parklands and dramatic mountain backdrops, residents enjoy infinity pools, tennis courts, and smart home enabled residences.',
      startingPrice: 89000,
      priceRangeMax: 320000,
      totalUnits: 140,
      availableUnits: 18,
      status: 'active',
      completionStatus: 'under_construction',
      expectedCompletionDate: 'Q4 2026',
      constructionProgress: 85,
      featured: true,
      ownershipType: 'freehold',
      heroImage: mediaMap['villa-detail.png']?.id,
      gallery: [mediaMap['hero-villa.png']?.id, mediaMap['interior-living.png']?.id].filter(Boolean),
      latitude: 23.5786,
      longitude: 58.2986,
      addressLine: 'Muscat Hills Golf Course Avenue, Airport Corridor, Muscat',
      customHighlights: [
        { title: 'Golf Course Fairway Views', icon: 'tree', description: 'Unobstructed green views across the golf course' },
        { title: 'Smart Home Automation', icon: 'layer', description: 'Integrated climate, lighting, and access control' },
        { title: 'Infinity Lap Pool', icon: 'water', description: 'Temperature controlled resort pool with sun deck' },
      ],
    },
  ]

  const projects: Record<string, any> = {}
  for (const prj of projectDefs) {
    let p = await payload.find({ collection: 'projects', where: { slug: { equals: prj.slug } }, limit: 1 }).then(r => r.docs[0])
    if (!p) {
      p = await payload.create({ collection: 'projects', data: prj as any })
    }
    projects[prj.slug] = p
  }
  console.log('✓ Master Projects seeded')

  // 10. Rich Property Listings
  const propertyShowcases = [
    {
      title: 'Ultra-Luxury 5-Bedroom Beachfront Villa in Al Mouj',
      slug: 'ultra-luxury-5-bed-beachfront-villa-al-mouj',
      purpose: 'sale',
      category: 'residential',
      propertyType: types['luxury-villa']?.id,
      listingCategory: 'premium',
      price: 580000,
      priceType: 'negotiable',
      bedrooms: 5,
      masterBedrooms: 4,
      bathrooms: 6,
      guestBathrooms: 1,
      livingRooms: 2,
      diningRooms: 1,
      kitchens: 2,
      maidRooms: 1,
      maidBathrooms: 1,
      studyRooms: 1,
      storageRooms: 1,
      laundryRooms: 1,
      parkingSpaces: 3,
      builtUpArea: 620,
      plotArea: 780,
      carpetArea: 540,
      balconyArea: 65,
      terraceArea: 90,
      areaUnit: 'sqm',
      furnishing: 'fully_furnished',
      furnishingDescription: 'Designer Italian furniture package, Poliform wardrobes, and Miele integrated kitchen.',
      orientation: 'north_east',
      viewType: ['sea', 'garden', 'pool'],
      yearBuilt: 2024,
      buildingCondition: 'excellent',
      constructionStatus: 'ready',
      constructionQuality: 'luxury',
      location: areas['al-mouj']?.id,
      project: projects['al-mouj-waterfront-residences']?.id,
      developer: devs['al-mouj-muscat']?.id,
      assignedAgent: agents[0].user.id,
      agentAssignments: [{ agent: agents[0].user.id, assignmentType: 'primary', isPrimary: true }],
      featured: true,
      serviceCharge: 1800,
      maintenanceFee: 1200,
      latitude: 23.6276,
      longitude: 58.2831,
      address: {
        country: 'Oman',
        governorate: 'Muscat',
        wilayat: 'Seeb',
        city: 'Muscat',
        area: 'Al Mouj',
        street: 'Sector 4 Beachfront Promenade',
        buildingName: 'Villa Azure',
        buildingNumber: 'Villa 14',
        addressLine: 'Villa 14, Beachfront Promenade, Al Mouj, Muscat',
        landmark: 'Near Al Mouj Marina Yacht Club',
      },
      shortDescription: 'Magnificent 5-bedroom private beachfront villa boasting uninterrupted ocean panoramas, private infinity pool, and direct beach access.',
      description: 'An architectural tour de force in Oman most prestigious residential address. This signature villa is designed for grand entertaining and effortless coastal living. Featuring double-height ceilings, floor-to-ceiling Schuco glass, a private elevator, and bespoke marble finishes throughout. Step directly from your manicured lawn onto the golden sands of Al Mouj beach.',
      propertyMedia: [
        { media: mediaMap['hero-villa.png']?.id, mediaType: 'image', isPrimary: true, caption: 'Villa Facade & Private Beachfront Pool' },
        { media: mediaMap['interior-living.png']?.id, mediaType: 'image', isPrimary: false, caption: 'Double-Height Living & Dining Saloon' },
        { media: mediaMap['villa-detail.png']?.id, mediaType: 'image', isPrimary: false, caption: 'Master Suite Terrace with Sea View' },
        { media: mediaMap['muscat-skyline.png']?.id, mediaType: 'image', isPrimary: false, caption: 'Sunset Panorama over the Coast' },
      ].filter(pm => Boolean(pm.media)),
      amenities: amenitiesList.slice(0, 8).map(a => a.id),
      features: featuresList.slice(0, 7).map(f => f.id),
      floorPlans: [
        { title: 'Ground Floor Living & Pool Suite', file: mediaMap['interior-living.png']?.id, floor: 'Ground Floor', area: 340, bedrooms: 1, bathrooms: 2 },
        { title: 'First Floor Master Suites', file: mediaMap['villa-detail.png']?.id, floor: 'First Floor', area: 280, bedrooms: 4, bathrooms: 4 },
      ].filter(fp => Boolean(fp.file)),
    },
    {
      title: 'Golf Course View Penthouse at Muscat Hills',
      slug: 'golf-course-view-penthouse-muscat-hills',
      purpose: 'sale',
      category: 'residential',
      propertyType: types['penthouse']?.id,
      listingCategory: 'featured',
      price: 245000,
      priceType: 'negotiable',
      bedrooms: 3,
      masterBedrooms: 3,
      bathrooms: 4,
      guestBathrooms: 1,
      livingRooms: 1,
      diningRooms: 1,
      kitchens: 1,
      maidRooms: 1,
      parkingSpaces: 2,
      builtUpArea: 310,
      carpetArea: 265,
      terraceArea: 75,
      areaUnit: 'sqm',
      furnishing: 'semi_furnished',
      orientation: 'north',
      viewType: ['mountain', 'garden', 'pool'],
      yearBuilt: 2023,
      floorNumberLevel: 5,
      totalFloors: 5,
      tower: 'Fairway Tower A',
      buildingCondition: 'excellent',
      constructionStatus: 'ready',
      constructionQuality: 'luxury',
      location: areas['muscat-hills']?.id,
      project: projects['the-links-at-muscat-hills']?.id,
      developer: devs['muscat-hills-resort']?.id,
      assignedAgent: agents[1].user.id,
      agentAssignments: [{ agent: agents[1].user.id, assignmentType: 'primary', isPrimary: true }],
      featured: true,
      serviceCharge: 1100,
      latitude: 23.5786,
      longitude: 58.2986,
      address: {
        country: 'Oman',
        governorate: 'Muscat',
        wilayat: 'Bawshar',
        city: 'Muscat',
        area: 'Muscat Hills',
        buildingName: 'Fairway Tower A',
        floorNumber: '5',
        unitNumber: 'Penthouse 501',
        addressLine: 'Penthouse 501, Fairway Tower A, Muscat Hills',
        landmark: 'Opposite Muscat Hills Clubhouse',
      },
      shortDescription: 'Spectacular top-floor penthouse with a sprawling wrap-around terrace overlooking the 18-hole championship golf course.',
      description: 'Experience refined elevated living at Muscat Hills. This top-floor penthouse features private key-card elevator access, floor-to-ceiling glass wrapping around the living salon, and a vast rooftop entertaining deck equipped with an outdoor barbecue and lounge.',
      propertyMedia: [
        { media: mediaMap['villa-detail.png']?.id, mediaType: 'image', isPrimary: true, caption: 'Panoramic Golf Views from Terrace' },
        { media: mediaMap['interior-living.png']?.id, mediaType: 'image', isPrimary: false, caption: 'Open-Plan Living & Dining Space' },
        { media: mediaMap['hero-villa.png']?.id, mediaType: 'image', isPrimary: false, caption: 'Master Bedroom Suite' },
      ].filter(pm => Boolean(pm.media)),
      amenities: amenitiesList.slice(2, 9).map(a => a.id),
      features: featuresList.slice(1, 8).map(f => f.id),
    },
    {
      title: 'Modern 2-Bedroom Marina View Apartment',
      slug: 'modern-2-bed-marina-view-apartment',
      purpose: 'rent',
      pricePeriod: 'monthly',
      category: 'residential',
      propertyType: types['apartment']?.id,
      listingCategory: 'standard',
      price: 850,
      depositAmount: 850,
      bedrooms: 2,
      masterBedrooms: 2,
      bathrooms: 3,
      guestBathrooms: 1,
      livingRooms: 1,
      kitchens: 1,
      parkingSpaces: 1,
      builtUpArea: 145,
      balconyArea: 18,
      areaUnit: 'sqm',
      furnishing: 'fully_furnished',
      orientation: 'north_west',
      viewType: ['sea', 'community'],
      floorNumberLevel: 3,
      totalFloors: 6,
      tower: 'Marsa 2',
      yearBuilt: 2022,
      location: areas['al-mouj']?.id,
      project: projects['al-mouj-waterfront-residences']?.id,
      developer: devs['al-mouj-muscat']?.id,
      assignedAgent: agents[0].user.id,
      agentAssignments: [{ agent: agents[0].user.id, assignmentType: 'primary', isPrimary: true }],
      featured: true,
      latitude: 23.6276,
      longitude: 58.2831,
      address: {
        country: 'Oman',
        governorate: 'Muscat',
        city: 'Muscat',
        area: 'Al Mouj',
        buildingName: 'Marsa Gardens 2',
        unitNumber: 'Apt 308',
        addressLine: 'Apt 308, Marsa Gardens 2, Al Mouj Marina',
      },
      shortDescription: 'Chic fully furnished 2-bedroom apartment with balcony overlooking the marina yacht basin.',
      description: 'Turn-key waterfront luxury living. This 2-bedroom residence comes fully furnished with bespoke contemporary furniture, fully fitted kitchen with Bosch appliances, and smart climate controls. Steps away from fine dining, cafes, and supermarkets on the marina promenade.',
      propertyMedia: [
        { media: mediaMap['interior-living.png']?.id, mediaType: 'image', isPrimary: true, caption: 'Living Room with Marina Balcony' },
        { media: mediaMap['muscat-skyline.png']?.id, mediaType: 'image', isPrimary: false, caption: 'Marina Sunset View' },
      ].filter(pm => Boolean(pm.media)),
      amenities: amenitiesList.slice(0, 6).map(a => a.id),
      features: featuresList.slice(0, 5).map(f => f.id),
    },
    {
      title: 'Executive 4-Bedroom Townhouse in Shatti Al Qurum',
      slug: 'executive-4-bed-townhouse-shatti-al-qurum',
      purpose: 'sale',
      category: 'residential',
      propertyType: types['townhouse']?.id,
      listingCategory: 'featured',
      price: 310000,
      priceType: 'fixed',
      bedrooms: 4,
      masterBedrooms: 3,
      bathrooms: 5,
      guestBathrooms: 1,
      livingRooms: 2,
      diningRooms: 1,
      kitchens: 1,
      maidRooms: 1,
      parkingSpaces: 2,
      builtUpArea: 380,
      plotArea: 320,
      areaUnit: 'sqm',
      furnishing: 'unfurnished',
      orientation: 'north',
      viewType: ['city', 'garden'],
      yearBuilt: 2023,
      buildingCondition: 'excellent',
      location: areas['shati-al-qurum']?.id,
      assignedAgent: agents[1].user.id,
      agentAssignments: [{ agent: agents[1].user.id, assignmentType: 'primary', isPrimary: true }],
      featured: false,
      latitude: 23.6007,
      longitude: 58.4655,
      address: {
        country: 'Oman',
        governorate: 'Muscat',
        city: 'Muscat',
        area: 'Shatti Al Qurum',
        street: 'Diplomatic Enclave Way',
        addressLine: 'Shatti Al Qurum Beach Road, Muscat',
        landmark: 'Near Grand Hyatt Muscat',
      },
      shortDescription: 'Contemporary 4-bedroom family townhouse within walking distance of Shatti Beach and the Royal Opera House.',
      description: 'Located in the prime diplomatic district of Shatti Al Qurum, this elegant townhouse offers generous proportions across three levels. Features include a private garden patio, rooftop sunset terrace, and high-spec Italian porcelain flooring.',
      propertyMedia: [
        { media: mediaMap['hero-villa.png']?.id, mediaType: 'image', isPrimary: true, caption: 'Townhouse Exterior & Garden' },
        { media: mediaMap['interior-living.png']?.id, mediaType: 'image', isPrimary: false, caption: 'Reception Hall' },
      ].filter(pm => Boolean(pm.media)),
      amenities: amenitiesList.slice(1, 6).map(a => a.id),
      features: featuresList.slice(0, 6).map(f => f.id),
    },
    {
      title: 'Grade-A Fitted Commercial Office in Al Khuwair',
      slug: 'grade-a-fitted-commercial-office-al-khuwair',
      purpose: 'rent',
      pricePeriod: 'monthly',
      category: 'commercial',
      propertyType: types['commercial-office']?.id,
      listingCategory: 'standard',
      price: 1400,
      depositAmount: 2800,
      bathrooms: 2,
      parkingSpaces: 4,
      builtUpArea: 220,
      areaUnit: 'sqm',
      furnishing: 'fully_furnished',
      orientation: 'east',
      viewType: ['city'],
      floorNumberLevel: 4,
      totalFloors: 10,
      tower: 'Oman Commercial Tower',
      yearBuilt: 2021,
      location: areas['al-khuwair']?.id,
      assignedAgent: agents[2].user.id,
      agentAssignments: [{ agent: agents[2].user.id, assignmentType: 'primary', isPrimary: true }],
      featured: false,
      latitude: 23.5859,
      longitude: 58.4184,
      address: {
        country: 'Oman',
        governorate: 'Muscat',
        city: 'Muscat',
        area: 'Al Khuwair',
        buildingName: 'Al Khuwair Business Center',
        floorNumber: '4',
        unitNumber: 'Office 402',
        addressLine: 'Office 402, Sultan Qaboos Street, Al Khuwair',
      },
      shortDescription: 'Turn-key Grade-A fitted office space with meeting rooms, executive cabins, and high-speed fiber connectivity.',
      description: 'Ideal corporate headquarters in the business heart of Al Khuwair. Includes reception area, 12-seat boardroom with video conferencing, 4 private executive cabins, open-plan workstation floor, and dedicated server room with backup power.',
      propertyMedia: [
        { media: mediaMap['muscat-skyline.png']?.id, mediaType: 'image', isPrimary: true, caption: 'Corporate Tower Exterior' },
        { media: mediaMap['interior-living.png']?.id, mediaType: 'image', isPrimary: false, caption: 'Boardroom & Executive Area' },
      ].filter(pm => Boolean(pm.media)),
      amenities: [amenitiesList[3], amenitiesList[8], amenitiesList[10]].filter(Boolean).map(a => a.id),
      features: [featuresList[0], featuresList[1], featuresList[7]].filter(Boolean).map(f => f.id),
    },
    {
      title: 'Prime Residential Villa Plot in Qurum Heights',
      slug: 'prime-residential-villa-plot-qurum-heights',
      purpose: 'sale',
      category: 'land',
      propertyType: types['residential-land']?.id,
      listingCategory: 'standard',
      price: 145000,
      priceType: 'negotiable',
      builtUpArea: 650,
      plotArea: 650,
      areaUnit: 'sqm',
      orientation: 'north_east',
      viewType: ['sea', 'city'],
      location: areas['qurum-heights']?.id,
      assignedAgent: agents[2].user.id,
      agentAssignments: [{ agent: agents[2].user.id, assignmentType: 'primary', isPrimary: true }],
      featured: false,
      latitude: 23.6180,
      longitude: 58.4890,
      address: {
        country: 'Oman',
        governorate: 'Muscat',
        city: 'Muscat',
        area: 'Qurum Heights',
        addressLine: 'Plot 284, Qurum Heights Elevated Ridge, Muscat',
      },
      shortDescription: 'Rare elevated residential plot with panoramic sea views, approved for a 3-storey luxury private villa.',
      description: 'A remarkable building opportunity on the Qurum Heights ridge. Enjoy unobstructed sea vistas and refreshing breezes. Complete with all municipal approvals, road access, three-phase power, and water connections ready for immediate construction.',
      propertyMedia: [
        { media: mediaMap['muscat-skyline.png']?.id, mediaType: 'image', isPrimary: true, caption: 'Elevated View from the Plot' },
      ].filter(pm => Boolean(pm.media)),
    },
  ]

  for (const pData of propertyShowcases) {
    let existing = await payload.find({ collection: 'properties', where: { slug: { equals: pData.slug } }, limit: 1 }).then(r => r.docs[0])
    if (!existing) {
      await payload.create({
        collection: 'properties',
        data: {
          ...pData,
          status: 'published',
          visibility: 'public',
          currency: 'OMR',
          pricePeriod: pData.pricePeriod ?? 'total',
        } as any,
      })
      console.log(`✓ Created Property: ${pData.title}`)
    } else {
      await payload.update({
        collection: 'properties',
        id: existing.id,
        data: {
          ...pData,
          status: 'published',
          visibility: 'public',
          currency: 'OMR',
          pricePeriod: pData.pricePeriod ?? 'total',
        } as any,
      })
      console.log(`✓ Updated Property: ${pData.title}`)
    }
  }

  console.log('=== Rich Seed Completed Successfully ===')
  clearTimeout(watchdog)
  process.exit(0)
}

seedRich().catch((err) => {
  console.error('Seed Rich Failed:', err)
  clearTimeout(watchdog)
  process.exit(1)
})
