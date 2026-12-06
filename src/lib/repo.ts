import { dbQuery, ensurePortalTables, getPool, isPostgresReady } from './db'
import {
  AGENTS,
  DEMO_USERS,
  DEVELOPERS,
  INITIAL_ACTIVITIES,
  INITIAL_AUDIT_LOGS,
  INITIAL_ENQUIRIES,
  INITIAL_FOLLOW_UPS,
  INITIAL_NOTIFICATIONS,
  INITIAL_REVIEWS,
  INITIAL_SAVED_SEARCHES,
  INITIAL_VIEWINGS,
  LOCATIONS,
  PROJECTS,
  PROPERTIES,
} from './data'
import { getStore, nextStoreId, nextStoreReference } from './store'
import type {
  AgentApplication,
  AgentProfile,
  AuditLogEntry,
  ConsentLogEntry,
  Developer,
  Enquiry,
  FollowUp,
  LeadActivity,
  LeadStatus,
  Locale,
  LocationItem,
  NotificationItem,
  Project,
  Property,
  PropertyDocument,
  PropertyStatus,
  ReviewItem,
  SavedSearch,
  StoredUserRecord,
  UserAccount,
  UserRole,
  ViewingRequest,
  ViewingStatus,
} from './types'

let seedPromise: Promise<void> | null = null

async function nextSequence(prefix: 'PROP' | 'LEAD' | 'VIEW' | 'DSR'): Promise<string> {
  if (!(await isPostgresReady())) {
    return nextStoreReference(getStore(), prefix)
  }
  const seqMap = {
    PROP: 'op_prop_ref_seq',
    LEAD: 'op_lead_ref_seq',
    VIEW: 'op_view_ref_seq',
    DSR: 'op_dsr_ref_seq',
  } as const
  const res = await dbQuery<{ val: string }>(`SELECT nextval('${seqMap[prefix]}') AS val`)
  const num = Number(res.rows[0]?.val || Date.now() % 100000)
  return `${prefix}-${String(num).padStart(6, '0')}`
}

async function generateNumericId(table: string): Promise<number> {
  if (!(await isPostgresReady())) {
    return nextStoreId(getStore())
  }
  const res = await dbQuery<{ next_id: string }>(
    `SELECT COALESCE(MAX(id), 2000) + 1 AS next_id FROM ${table}`,
  )
  return Number(res.rows[0]?.next_id || 2001)
}

function attachDefaultDocs(p: Property): Property {
  return {
    ...p,
    locationPrecision: p.locationPrecision || 'exact',
    documents:
      p.documents && p.documents.length > 0
        ? p.documents
        : [
            {
              id: `doc-brochure-${p.id}`,
              title: { en: `${p.reference} Brochure & Spec Sheet`, ar: `كتيب ومواصفات ${p.reference}` },
              filename: p.images[0] || '',
              mimeType: 'image/webp',
              accessLevel: 'public',
              docType: 'brochure',
            },
            {
              id: `doc-deed-${p.id}`,
              title: { en: `${p.reference} Verified Title Deed Summary`, ar: `ملخص سند الملكية ${p.reference}` },
              filename: p.images[0] || '',
              mimeType: 'image/webp',
              accessLevel: 'customer',
              docType: 'title_deed',
            },
          ],
  }
}

export async function ensureDbReady(): Promise<void> {
  if (!(await isPostgresReady())) return
  await ensurePortalTables()

  if (!seedPromise) {
    seedPromise = (async () => {
      const propCount = await dbQuery<{ c: string }>('SELECT COUNT(*) AS c FROM op_properties')
      if (Number(propCount.rows[0]?.c || 0) === 0) {
        for (const loc of LOCATIONS) {
          await dbQuery(
            `INSERT INTO op_locations (id, slug, type, parent_id, latitude, longitude, image, featured, data)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb) ON CONFLICT (id) DO NOTHING`,
            [
              loc.id,
              loc.slug,
              loc.type,
              loc.parentId ?? null,
              loc.latitude,
              loc.longitude,
              loc.image,
              loc.featured,
              JSON.stringify(loc),
            ],
          )
        }
        for (const dev of DEVELOPERS) {
          await dbQuery(
            `INSERT INTO op_developers (id, slug, data) VALUES ($1,$2,$3::jsonb) ON CONFLICT (id) DO NOTHING`,
            [dev.id, dev.slug, JSON.stringify(dev)],
          )
        }
        for (const prj of PROJECTS) {
          await dbQuery(
            `INSERT INTO op_projects (id, reference, slug, developer_id, location_id, data)
             VALUES ($1,$2,$3,$4,$5,$6::jsonb) ON CONFLICT (id) DO NOTHING`,
            [prj.id, prj.reference, prj.slug, prj.developerId, prj.locationId, JSON.stringify(prj)],
          )
        }
        for (const ag of AGENTS) {
          await dbQuery(
            `INSERT INTO op_agents (id, user_id, slug, email, data) VALUES ($1,$2,$3,$4,$5::jsonb) ON CONFLICT (id) DO NOTHING`,
            [ag.id, ag.userId, ag.slug, ag.email, JSON.stringify(ag)],
          )
        }
        for (const rawProp of PROPERTIES) {
          const prop = attachDefaultDocs(rawProp)
          await dbQuery(
            `INSERT INTO op_properties (id, reference, slug, slug_ar, purpose, property_type, status, visibility, featured, price, location_id, location_slug, assigned_agent_id, published_at, data)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15::jsonb) ON CONFLICT (id) DO NOTHING`,
            [
              prop.id,
              prop.reference,
              prop.slug,
              prop.slugAr ?? null,
              prop.purpose,
              prop.propertyType,
              prop.status,
              prop.visibility,
              prop.featured,
              prop.price,
              prop.locationId,
              prop.locationSlug,
              prop.assignedAgentId,
              prop.publishedAt,
              JSON.stringify(prop),
            ],
          )
        }
      }

      const userCount = await dbQuery<{ c: string }>('SELECT COUNT(*) AS c FROM op_users')
      if (Number(userCount.rows[0]?.c || 0) === 0) {
        for (const u of DEMO_USERS) {
          await dbQuery(
            `INSERT INTO op_users (id, email, phone, name_en, name_ar, role, status, preferred_language, mfa_enabled, session_version, preferences)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb) ON CONFLICT (id) DO NOTHING`,
            [
              u.id,
              u.email.toLowerCase(),
              u.phone,
              u.name.en,
              u.name.ar,
              u.role,
              u.status,
              u.preferredLanguage,
              false,
              1,
              u.preferences ? JSON.stringify(u.preferences) : null,
            ],
          )
        }
        for (const enq of INITIAL_ENQUIRIES) {
          await dbQuery(
            `INSERT INTO op_enquiries (id, reference, property_id, project_id, customer_id, assigned_agent_id, status, data, created_at)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9) ON CONFLICT (id) DO NOTHING`,
            [
              enq.id,
              enq.reference,
              enq.propertyId ?? null,
              enq.projectId ?? null,
              enq.customerId ?? null,
              enq.assignedAgentId,
              enq.status,
              JSON.stringify(enq),
              enq.createdAt,
            ],
          )
        }
        for (const vw of INITIAL_VIEWINGS) {
          await dbQuery(
            `INSERT INTO op_viewings (id, reference, property_id, customer_id, assigned_agent_id, status, data, created_at)
             VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8) ON CONFLICT (id) DO NOTHING`,
            [
              vw.id,
              vw.reference,
              vw.propertyId,
              vw.customerId,
              vw.assignedAgentId,
              vw.status,
              JSON.stringify(vw),
              vw.createdAt,
            ],
          )
        }
        for (const fu of INITIAL_FOLLOW_UPS) {
          await dbQuery(
            `INSERT INTO op_follow_ups (id, lead_id, agent_id, status, data) VALUES ($1,$2,$3,$4,$5::jsonb) ON CONFLICT (id) DO NOTHING`,
            [fu.id, fu.leadId, fu.agentId, fu.status, JSON.stringify(fu)],
          )
        }
        for (const act of INITIAL_ACTIVITIES) {
          await dbQuery(
            `INSERT INTO op_lead_activities (id, lead_id, agent_id, data, created_at) VALUES ($1,$2,$3,$4::jsonb,$5) ON CONFLICT (id) DO NOTHING`,
            [act.id, act.leadId, act.agentId, JSON.stringify(act), act.createdAt],
          )
        }
        for (const rev of INITIAL_REVIEWS) {
          await dbQuery(
            `INSERT INTO op_reviews (id, target_type, target_id, customer_id, status, data, created_at)
             VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7) ON CONFLICT (id) DO NOTHING`,
            [rev.id, rev.targetType, rev.targetId, rev.customerId, rev.status, JSON.stringify({ ...rev, helpfulVoterIds: [] }), rev.createdAt],
          )
        }
        for (const n of INITIAL_NOTIFICATIONS) {
          await dbQuery(
            `INSERT INTO op_notifications (id, user_id, read, data, created_at) VALUES ($1,$2,$3,$4::jsonb,$5) ON CONFLICT (id) DO NOTHING`,
            [n.id, n.userId, n.read, JSON.stringify(n), n.createdAt],
          )
        }
        for (const ss of INITIAL_SAVED_SEARCHES) {
          await dbQuery(
            `INSERT INTO op_saved_searches (id, customer_id, alerts_enabled, data, created_at) VALUES ($1,$2,$3,$4::jsonb,$5) ON CONFLICT (id) DO NOTHING`,
            [ss.id, ss.customerId, ss.alertsEnabled, JSON.stringify(ss), ss.createdAt],
          )
        }
        await dbQuery(
          `INSERT INTO op_favorites (user_id, property_id) VALUES (201, 19), (201, 21) ON CONFLICT DO NOTHING`,
        )
        for (const log of INITIAL_AUDIT_LOGS) {
          await dbQuery(
            `INSERT INTO op_audit_logs (id, actor_name, actor_role, action, resource, resource_id, summary, created_at)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT (id) DO NOTHING`,
            [log.id, log.actorName, log.actorRole, log.action, log.resource, log.resourceId, log.summary, log.createdAt],
          )
        }
      }
    })().catch((err) => {
      seedPromise = null
      throw err
    })
  }
  await seedPromise
}

function mapUserRow(row: Record<string, unknown>): StoredUserRecord {
  return {
    id: Number(row.id),
    email: String(row.email),
    phone: String(row.phone || ''),
    name: {
      en: String(row.name_en || ''),
      ar: String(row.name_ar || row.name_en || ''),
    },
    role: row.role as UserRole,
    status: row.status as UserAccount['status'],
    preferredLanguage: (row.preferred_language as Locale) || 'en',
    mfaEnabled: Boolean(row.mfa_enabled),
    mfaSecret: row.mfa_secret ? String(row.mfa_secret) : undefined,
    passwordHash: row.password_hash ? String(row.password_hash) : undefined,
    sessionVersion: Number(row.session_version || 1),
    deletionRequestedAt: row.deletion_requested_at ? new Date(String(row.deletion_requested_at)).toISOString() : undefined,
    preferences: (row.preferences as UserAccount['preferences']) || undefined,
  }
}

export async function listUsers(): Promise<StoredUserRecord[]> {
  if (!(await isPostgresReady())) {
    return getStore().users
  }
  await ensureDbReady()
  const res = await dbQuery('SELECT * FROM op_users ORDER BY id ASC')
  return res.rows.map((r) => mapUserRow(r))
}

export async function findUserById(id: number): Promise<StoredUserRecord | null> {
  if (!(await isPostgresReady())) {
    return getStore().users.find((u) => u.id === id) || null
  }
  await ensureDbReady()
  const res = await dbQuery('SELECT * FROM op_users WHERE id = $1 LIMIT 1', [id])
  return res.rows[0] ? mapUserRow(res.rows[0]) : null
}

export async function findUserByEmail(email: string): Promise<StoredUserRecord | null> {
  const norm = email.trim().toLowerCase()
  if (!(await isPostgresReady())) {
    return getStore().users.find((u) => u.email.toLowerCase() === norm) || null
  }
  await ensureDbReady()
  const res = await dbQuery('SELECT * FROM op_users WHERE LOWER(email) = $1 LIMIT 1', [norm])
  return res.rows[0] ? mapUserRow(res.rows[0]) : null
}

export async function isAdminClaimRequired(): Promise<boolean> {
  const users = await listUsers()
  const superAdmin = users.find((u) => u.role === 'super_admin' || u.role === 'admin')
  if (!superAdmin) return true
  if (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0) return false
  return !superAdmin.passwordHash
}

export async function claimAdminPassword(passwordHash: string, name?: string): Promise<StoredUserRecord | null> {
  if (!(await isPostgresReady())) {
    const store = getStore()
    const admin = store.users.find((u) => u.role === 'super_admin')
    if (!admin || admin.passwordHash) return null
    admin.passwordHash = passwordHash
    if (name && name.trim()) {
      admin.name = { en: name.trim(), ar: name.trim() }
    }
    return admin
  }
  await ensureDbReady()
  const res = await dbQuery(
    `SELECT * FROM op_users WHERE role IN ('super_admin', 'admin') ORDER BY id ASC LIMIT 1`,
  )
  const row = res.rows[0]
  if (!row || row.password_hash) return null
  const updated = await dbQuery(
    `UPDATE op_users SET password_hash = $1, name_en = COALESCE($2, name_en), status = 'active'
     WHERE id = $3 AND password_hash IS NULL RETURNING *`,
    [passwordHash, name?.trim() || null, row.id],
  )
  return updated.rows[0] ? mapUserRow(updated.rows[0]) : null
}

export async function createUser(input: {
  nameEn: string
  nameAr?: string
  email: string
  phone?: string
  role?: UserRole
  status?: UserAccount['status']
  passwordHash: string
  preferredLanguage?: Locale
}): Promise<StoredUserRecord> {
  const normEmail = input.email.trim().toLowerCase()
  const user: StoredUserRecord = {
    id: await generateNumericId('op_users'),
    name: { en: input.nameEn.trim(), ar: (input.nameAr || input.nameEn).trim() },
    email: normEmail,
    phone: (input.phone || '').trim(),
    role: input.role || 'customer',
    status: input.status || 'active',
    preferredLanguage: input.preferredLanguage || 'en',
    passwordHash: input.passwordHash,
    mfaEnabled: false,
    sessionVersion: 1,
  }
  if (!(await isPostgresReady())) {
    getStore().users.push(user)
    return user
  }
  await ensureDbReady()
  await dbQuery(
    `INSERT INTO op_users (id, email, phone, name_en, name_ar, role, status, preferred_language, password_hash, mfa_enabled, session_version)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
    [
      user.id,
      user.email,
      user.phone,
      user.name.en,
      user.name.ar,
      user.role,
      user.status,
      user.preferredLanguage,
      user.passwordHash,
      false,
      1,
    ],
  )
  return user
}

export async function updateUserMfa(
  userId: number,
  enabled: boolean,
  secret: string | null,
): Promise<StoredUserRecord | null> {
  if (!(await isPostgresReady())) {
    const u = getStore().users.find((x) => x.id === userId)
    if (!u) return null
    u.mfaEnabled = enabled
    u.mfaSecret = secret || undefined
    return u
  }
  await ensureDbReady()
  const res = await dbQuery(
    `UPDATE op_users SET mfa_enabled = $1, mfa_secret = $2 WHERE id = $3 RETURNING *`,
    [enabled, secret, userId],
  )
  return res.rows[0] ? mapUserRow(res.rows[0]) : null
}

export async function listLocations(): Promise<LocationItem[]> {
  if (!(await isPostgresReady())) return getStore().locations
  await ensureDbReady()
  const res = await dbQuery<{ data: LocationItem }>('SELECT data FROM op_locations ORDER BY id ASC')
  return res.rows.map((r) => r.data)
}

export async function listDevelopers(): Promise<Developer[]> {
  if (!(await isPostgresReady())) return getStore().developers
  await ensureDbReady()
  const res = await dbQuery<{ data: Developer }>('SELECT data FROM op_developers ORDER BY id ASC')
  return res.rows.map((r) => r.data)
}

export async function listProjects(): Promise<Project[]> {
  if (!(await isPostgresReady())) return getStore().projects
  await ensureDbReady()
  const res = await dbQuery<{ data: Project }>('SELECT data FROM op_projects ORDER BY id ASC')
  return res.rows.map((r) => r.data)
}

export async function listAgents(): Promise<AgentProfile[]> {
  if (!(await isPostgresReady())) return getStore().agents
  await ensureDbReady()
  const res = await dbQuery<{ data: AgentProfile }>('SELECT data FROM op_agents ORDER BY id ASC')
  return res.rows.map((r) => r.data)
}

export async function listProperties(): Promise<Property[]> {
  if (!(await isPostgresReady())) return getStore().properties
  await ensureDbReady()
  const res = await dbQuery<{ data: Property }>('SELECT data FROM op_properties ORDER BY published_at DESC, id DESC')
  return res.rows.map((r) => r.data)
}

export async function findPropertyBySlug(slug: string): Promise<Property | null> {
  const list = await listProperties()
  return list.find((p) => p.slug === slug || p.slugAr === slug) || null
}

export async function createPropertyListing(input: {
  titleEn: string
  titleAr: string
  shortDescriptionEn: string
  shortDescriptionAr: string
  descriptionEn: string
  descriptionAr: string
  purpose: Property['purpose']
  propertyType: Property['propertyType']
  price: number
  pricePeriod: Property['pricePeriod']
  locationId: number
  areaSqm: number
  bedrooms: number | null
  bathrooms: number | null
  furnishing: Property['furnishing']
  latitude?: number
  longitude?: number
  locationPrecision?: Property['locationPrecision']
  images: string[]
  documents?: PropertyDocument[]
  assignedAgentId: number
  status: PropertyStatus
  actorName: string
  actorRole: UserRole
}): Promise<Property> {
  const locations = await listLocations()
  const loc = locations.find((l) => l.id === input.locationId) || locations[0]
  const id = await generateNumericId('op_properties')
  const reference = await nextSequence('PROP')
  const slugBase = input.titleEn
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60)
  const slug = `${slugBase || 'oman-property'}-${reference.toLowerCase()}`
  const now = new Date().toISOString()

  const property: Property = {
    id,
    reference,
    slug,
    title: { en: input.titleEn.trim(), ar: input.titleAr.trim() || input.titleEn.trim() },
    shortTitle: { en: input.titleEn.trim(), ar: input.titleAr.trim() || input.titleEn.trim() },
    shortDescription: {
      en: input.shortDescriptionEn.trim(),
      ar: input.shortDescriptionAr.trim() || input.shortDescriptionEn.trim(),
    },
    description: {
      en: input.descriptionEn.trim(),
      ar: input.descriptionAr.trim() || input.descriptionEn.trim(),
    },
    purpose: input.purpose,
    category: input.propertyType === 'office' ? 'commercial' : input.propertyType === 'plot' ? 'land' : 'residential',
    propertyType: input.propertyType,
    listingCategory: 'featured',
    status: input.status,
    visibility: 'public',
    featured: input.status === 'published',
    price: input.price,
    priceType: 'negotiable',
    pricePeriod: input.pricePeriod,
    locationId: loc.id,
    locationSlug: loc.slug,
    locationName: loc.name,
    latitude: input.latitude ?? loc.latitude,
    longitude: input.longitude ?? loc.longitude,
    locationPrecision: input.locationPrecision || 'exact',
    areaSqm: input.areaSqm,
    bedrooms: input.bedrooms,
    bathrooms: input.bathrooms,
    parkingSpaces: 2,
    yearBuilt: 2026,
    furnishing: input.furnishing,
    orientation: 'north_east',
    buildingCondition: 'excellent',
    constructionQuality: 'luxury',
    views: [{ en: 'City & Coastal Panorama', ar: 'إطلالة ساحلية وعمرانية' }],
    features: [],
    amenities: [{ en: '24/7 Security & Concierge', ar: 'أمن وخدمة استقبال على مدار الساعة' }],
    assignedAgentId: input.assignedAgentId,
    images: input.images.length > 0 ? input.images : ['buildings (1)-1200x900.webp'],
    documents: input.documents || [],
    publishedAt: now,
    ratingSummary: { average: 0, count: 0 },
  }

  if (!(await isPostgresReady())) {
    getStore().properties.unshift(property)
  } else {
    await ensureDbReady()
    await dbQuery(
      `INSERT INTO op_properties (id, reference, slug, slug_ar, purpose, property_type, status, visibility, featured, price, location_id, location_slug, assigned_agent_id, published_at, data)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15::jsonb)`,
      [
        property.id,
        property.reference,
        property.slug,
        null,
        property.purpose,
        property.propertyType,
        property.status,
        property.visibility,
        property.featured,
        property.price,
        property.locationId,
        property.locationSlug,
        property.assignedAgentId,
        property.publishedAt,
        JSON.stringify(property),
      ],
    )
  }

  await appendAuditLog({
    actorName: input.actorName,
    actorRole: input.actorRole,
    action: 'property_created',
    resource: 'properties',
    resourceId: property.reference,
    summary: `Created ${property.reference} (${property.title.en}) as ${property.status}`,
  })

  if (property.status === 'published') {
    await notifyMatchingSavedSearches(property)
  }
  return property
}

export async function updatePropertyListing(
  id: number,
  patch: Partial<Property>,
  actorName: string,
  actorRole: UserRole,
): Promise<Property | null> {
  const list = await listProperties()
  const existing = list.find((p) => p.id === id)
  if (!existing) return null

  const previousStatus = existing.status
  const updated: Property = {
    ...existing,
    ...patch,
    id: existing.id,
    reference: existing.reference,
    slug: existing.slug,
  }
  if (patch.status === 'published' && previousStatus !== 'published') {
    updated.publishedAt = new Date().toISOString()
  }

  if (!(await isPostgresReady())) {
    const store = getStore()
    const idx = store.properties.findIndex((p) => p.id === id)
    if (idx !== -1) store.properties[idx] = updated
  } else {
    await ensureDbReady()
    await dbQuery(
      `UPDATE op_properties
       SET purpose=$1, property_type=$2, status=$3, visibility=$4, featured=$5, price=$6, location_id=$7, location_slug=$8, assigned_agent_id=$9, published_at=$10, data=$11::jsonb
       WHERE id=$12`,
      [
        updated.purpose,
        updated.propertyType,
        updated.status,
        updated.visibility,
        updated.featured,
        updated.price,
        updated.locationId,
        updated.locationSlug,
        updated.assignedAgentId,
        updated.publishedAt,
        JSON.stringify(updated),
        id,
      ],
    )
  }

  await appendAuditLog({
    actorName,
    actorRole,
    action: patch.status ? `property_${patch.status}` : 'property_updated',
    resource: 'properties',
    resourceId: updated.reference,
    summary: `Updated ${updated.reference} (${updated.title.en})${patch.status ? ` → ${patch.status}` : ''}`,
  })

  if (updated.status === 'published' && previousStatus !== 'published') {
    await notifyMatchingSavedSearches(updated)
  }
  return updated
}

async function notifyMatchingSavedSearches(property: Property): Promise<void> {
  const searches = await listSavedSearches()
  for (const s of searches) {
    if (!s.alertsEnabled) continue
    if (s.purpose && s.purpose !== property.purpose) continue
    if (s.propertyType && s.propertyType !== property.propertyType) continue
    if (s.locationId && s.locationId !== property.locationId) continue
    if (s.minPrice && property.price < s.minPrice) continue
    if (s.maxPrice && property.price > s.maxPrice) continue
    if (s.bedrooms && (property.bedrooms ?? 0) < s.bedrooms) continue

    await addNotification({
      userId: s.customerId,
      title: {
        en: `New Match for "${s.name}" · ${property.reference}`,
        ar: `عقار جديد يطابق "${s.name}" · ${property.reference}`,
      },
      message: {
        en: `${property.title.en} is now published at ${property.price.toLocaleString()} OMR.`,
        ar: `تم نشر ${property.title.ar} بسعر ${property.price.toLocaleString()} ر.ع.`,
      },
      type: 'property',
      link: `/properties/${property.slug}`,
    })
  }
}

export async function listEnquiries(): Promise<Enquiry[]> {
  if (!(await isPostgresReady())) return getStore().enquiries
  await ensureDbReady()
  const res = await dbQuery<{ data: Enquiry }>('SELECT data FROM op_enquiries ORDER BY created_at DESC')
  return res.rows.map((r) => r.data)
}

export async function addEnquiryRecord(input: {
  propertyId?: number
  projectId?: number
  customerId?: number
  guestName: string
  guestEmail: string
  guestPhone: string
  preferredContactMethod: 'phone' | 'whatsapp' | 'email'
  message: string
}): Promise<Enquiry> {
  const properties = await listProperties()
  const prop = input.propertyId ? properties.find((p) => p.id === input.propertyId) : undefined
  const assignedAgentId = prop?.assignedAgentId ?? 144
  const id = await generateNumericId('op_enquiries')
  const reference = await nextSequence('LEAD')
  const now = new Date().toISOString()

  const enquiry: Enquiry = {
    id,
    reference,
    propertyId: input.propertyId,
    projectId: input.projectId,
    customerId: input.customerId,
    guestName: input.guestName.trim(),
    guestEmail: input.guestEmail.trim(),
    guestPhone: input.guestPhone.trim(),
    preferredContactMethod: input.preferredContactMethod,
    message: input.message.trim(),
    assignedAgentId,
    status: 'new',
    priority: 'medium',
    internalNotes: [],
    createdAt: now,
  }

  if (!(await isPostgresReady())) {
    getStore().enquiries.unshift(enquiry)
  } else {
    await ensureDbReady()
    await dbQuery(
      `INSERT INTO op_enquiries (id, reference, property_id, project_id, customer_id, assigned_agent_id, status, data, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9)`,
      [
        enquiry.id,
        enquiry.reference,
        enquiry.propertyId ?? null,
        enquiry.projectId ?? null,
        enquiry.customerId ?? null,
        enquiry.assignedAgentId,
        enquiry.status,
        JSON.stringify(enquiry),
        enquiry.createdAt,
      ],
    )
  }

  await recordConsent({ email: enquiry.guestEmail, purpose: 'essential', granted: true, source: 'enquiry_form' })
  await addNotification({
    userId: assignedAgentId,
    title: { en: `New Lead · ${enquiry.reference}`, ar: `عميل جديد · ${enquiry.reference}` },
    message: {
      en: `${enquiry.guestName} submitted an enquiry${prop ? ` for ${prop.reference}` : ''}.`,
      ar: `أرسل ${enquiry.guestName} استفساراً جديداً.`,
    },
    type: 'lead',
    link: '/dashboard/agent',
  })

  return enquiry
}

export async function updateLeadRecord(
  id: number,
  patch: { status?: LeadStatus; internalNote?: string; assignedAgentId?: number },
): Promise<Enquiry | null> {
  const list = await listEnquiries()
  const existing = list.find((e) => e.id === id)
  if (!existing) return null

  const updated: Enquiry = { ...existing, internalNotes: [...existing.internalNotes] }
  if (patch.status) updated.status = patch.status
  if (patch.assignedAgentId) updated.assignedAgentId = patch.assignedAgentId
  if (patch.internalNote && patch.internalNote.trim()) {
    updated.internalNotes.unshift(patch.internalNote.trim())
  }

  if (!(await isPostgresReady())) {
    const store = getStore()
    const idx = store.enquiries.findIndex((e) => e.id === id)
    if (idx !== -1) store.enquiries[idx] = updated
  } else {
    await ensureDbReady()
    await dbQuery(
      `UPDATE op_enquiries SET status=$1, assigned_agent_id=$2, data=$3::jsonb WHERE id=$4`,
      [updated.status, updated.assignedAgentId, JSON.stringify(updated), id],
    )
  }

  const activity: LeadActivity = {
    id: await generateNumericId('op_lead_activities'),
    leadId: id,
    agentId: updated.assignedAgentId,
    type: patch.status ? 'status_change' : 'note',
    summary: `${patch.status ? `Pipeline moved to ${patch.status}` : 'Updated lead'}${patch.internalNote ? ` — ${patch.internalNote}` : ''}`,
    createdAt: new Date().toISOString(),
  }

  if (!(await isPostgresReady())) {
    getStore().activities.unshift(activity)
  } else {
    await dbQuery(
      `INSERT INTO op_lead_activities (id, lead_id, agent_id, data, created_at) VALUES ($1,$2,$3,$4::jsonb,$5)`,
      [activity.id, activity.leadId, activity.agentId, JSON.stringify(activity), activity.createdAt],
    )
  }
  return updated
}

export async function listViewings(): Promise<ViewingRequest[]> {
  if (!(await isPostgresReady())) return getStore().viewings
  await ensureDbReady()
  const res = await dbQuery<{ data: ViewingRequest }>('SELECT data FROM op_viewings ORDER BY created_at DESC')
  return res.rows.map((r) => r.data)
}

export async function addViewingRecord(input: {
  propertyId: number
  customerId: number
  customerName: string
  customerEmail: string
  requestedDate: string
  requestedTime: string
  customerNotes?: string
}): Promise<ViewingRequest> {
  const properties = await listProperties()
  const prop = properties.find((p) => p.id === input.propertyId)
  const assignedAgentId = prop?.assignedAgentId ?? 144
  const id = await generateNumericId('op_viewings')
  const reference = await nextSequence('VIEW')
  const now = new Date().toISOString()

  const viewing: ViewingRequest = {
    id,
    reference,
    propertyId: input.propertyId,
    customerId: input.customerId,
    customerName: input.customerName,
    customerEmail: input.customerEmail,
    assignedAgentId,
    requestedDate: input.requestedDate,
    requestedTime: input.requestedTime,
    status: 'requested',
    customerNotes: input.customerNotes,
    createdAt: now,
  }

  if (!(await isPostgresReady())) {
    getStore().viewings.unshift(viewing)
  } else {
    await ensureDbReady()
    await dbQuery(
      `INSERT INTO op_viewings (id, reference, property_id, customer_id, assigned_agent_id, status, data, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8)`,
      [
        viewing.id,
        viewing.reference,
        viewing.propertyId,
        viewing.customerId,
        viewing.assignedAgentId,
        viewing.status,
        JSON.stringify(viewing),
        viewing.createdAt,
      ],
    )
  }

  await addNotification({
    userId: assignedAgentId,
    title: { en: `Viewing Request · ${viewing.reference}`, ar: `طلب معاينة · ${viewing.reference}` },
    message: {
      en: `${input.customerName} requested a viewing on ${input.requestedDate} at ${input.requestedTime}.`,
      ar: `طلب ${input.customerName} معاينة بتاريخ ${input.requestedDate}.`,
    },
    type: 'viewing',
    link: '/dashboard/agent',
  })

  return viewing
}

export async function updateViewingRecord(
  id: number,
  status: ViewingStatus,
  requestedDate?: string,
  requestedTime?: string,
): Promise<ViewingRequest | null> {
  const list = await listViewings()
  const existing = list.find((v) => v.id === id)
  if (!existing) return null

  const updated: ViewingRequest = {
    ...existing,
    status,
    requestedDate: requestedDate || existing.requestedDate,
    requestedTime: requestedTime || existing.requestedTime,
  }

  if (!(await isPostgresReady())) {
    const store = getStore()
    const idx = store.viewings.findIndex((v) => v.id === id)
    if (idx !== -1) store.viewings[idx] = updated
  } else {
    await ensureDbReady()
    await dbQuery(
      `UPDATE op_viewings SET status=$1, data=$2::jsonb WHERE id=$3`,
      [updated.status, JSON.stringify(updated), id],
    )
  }
  return updated
}

export async function listFollowUps(): Promise<FollowUp[]> {
  if (!(await isPostgresReady())) return getStore().followUps
  await ensureDbReady()
  const res = await dbQuery<{ data: FollowUp }>('SELECT data FROM op_follow_ups ORDER BY id DESC')
  return res.rows.map((r) => r.data)
}

export async function addFollowUpRecord(leadId: number, agentId: number, title: string): Promise<FollowUp> {
  const followUp: FollowUp = {
    id: await generateNumericId('op_follow_ups'),
    leadId,
    agentId,
    title: title.trim(),
    priority: 'medium',
    dueDate: new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10),
    dueTime: '10:00',
    type: 'call',
    status: 'pending',
  }
  if (!(await isPostgresReady())) {
    getStore().followUps.unshift(followUp)
  } else {
    await ensureDbReady()
    await dbQuery(
      `INSERT INTO op_follow_ups (id, lead_id, agent_id, status, data) VALUES ($1,$2,$3,$4,$5::jsonb)`,
      [followUp.id, followUp.leadId, followUp.agentId, followUp.status, JSON.stringify(followUp)],
    )
  }
  return followUp
}

export async function toggleFollowUpRecord(id: number): Promise<FollowUp | null> {
  const list = await listFollowUps()
  const existing = list.find((f) => f.id === id)
  if (!existing) return null
  const updated: FollowUp = {
    ...existing,
    status: existing.status === 'completed' ? 'pending' : 'completed',
  }
  if (!(await isPostgresReady())) {
    const store = getStore()
    const idx = store.followUps.findIndex((f) => f.id === id)
    if (idx !== -1) store.followUps[idx] = updated
  } else {
    await ensureDbReady()
    await dbQuery(`UPDATE op_follow_ups SET status=$1, data=$2::jsonb WHERE id=$3`, [
      updated.status,
      JSON.stringify(updated),
      id,
    ])
  }
  return updated
}

export async function listReviews(): Promise<ReviewItem[]> {
  if (!(await isPostgresReady())) return getStore().reviews
  await ensureDbReady()
  const res = await dbQuery<{ data: ReviewItem }>('SELECT data FROM op_reviews ORDER BY created_at DESC')
  return res.rows.map((r) => r.data)
}

export async function checkReviewEligibility(
  customerId: number,
  targetType: 'property' | 'agent' | 'project',
  targetId: number,
): Promise<{ eligible: boolean; reason?: string }> {
  const reviews = await listReviews()
  if (reviews.some((r) => r.customerId === customerId && r.targetType === targetType && r.targetId === targetId)) {
    return { eligible: false, reason: 'You have already submitted a review for this target.' }
  }
  const viewings = await listViewings()
  const enquiries = await listEnquiries()

  if (targetType === 'property') {
    const hasViewing = viewings.some(
      (v) => v.customerId === customerId && v.propertyId === targetId && v.status === 'completed',
    )
    const hasEnquiry = enquiries.some(
      (e) =>
        e.customerId === customerId &&
        e.propertyId === targetId &&
        ['viewing_scheduled', 'negotiating', 'converted'].includes(e.status),
    )
    if (!hasViewing && !hasEnquiry) {
      return {
        eligible: false,
        reason: 'Only customers with a completed viewing or active negotiation may review this property.',
      }
    }
  }
  return { eligible: true }
}

export async function addReviewRecord(input: {
  targetType: 'property' | 'agent' | 'project'
  targetId: number
  customerId: number
  customerName: string
  overall: number
  title: string
  comment: string
}): Promise<ReviewItem> {
  const review: ReviewItem = {
    id: await generateNumericId('op_reviews'),
    targetType: input.targetType,
    targetId: input.targetId,
    customerId: input.customerId,
    customerName: input.customerName,
    overall: Math.min(5, Math.max(1, input.overall)),
    title: input.title.trim(),
    comment: input.comment.trim(),
    status: 'pending',
    verifiedInteraction: true,
    helpfulCount: 0,
    helpfulVoterIds: [],
    createdAt: new Date().toISOString(),
  }

  if (!(await isPostgresReady())) {
    getStore().reviews.unshift(review)
  } else {
    await ensureDbReady()
    await dbQuery(
      `INSERT INTO op_reviews (id, target_type, target_id, customer_id, status, data, created_at)
       VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7)`,
      [
        review.id,
        review.targetType,
        review.targetId,
        review.customerId,
        review.status,
        JSON.stringify(review),
        review.createdAt,
      ],
    )
  }
  return review
}

async function recomputeTargetRating(targetType: ReviewItem['targetType'], targetId: number): Promise<void> {
  const reviews = await listReviews()
  const approved = reviews.filter(
    (r) => r.targetType === targetType && r.targetId === targetId && r.status === 'approved',
  )
  const count = approved.length
  const avg = count > 0 ? Math.round((approved.reduce((s, r) => s + r.overall, 0) / count) * 10) / 10 : 0
  if (targetType === 'property') {
    const props = await listProperties()
    const target = props.find((p) => p.id === targetId)
    if (target) {
      await updatePropertyListing(targetId, { ratingSummary: { average: avg, count } }, 'System Rollup', 'super_admin')
    }
  }
}

export async function updateReviewRecord(
  id: number,
  patch: {
    status?: ReviewItem['status']
    helpfulVoterId?: number
    agentResponse?: string
    actorName?: string
    actorRole?: UserRole
  },
): Promise<{ review: ReviewItem | null; conflict?: boolean }> {
  const list = await listReviews()
  const existing = list.find((r) => r.id === id)
  if (!existing) return { review: null }

  const updated: ReviewItem = { ...existing, helpfulVoterIds: [...(existing.helpfulVoterIds || [])] }

  if (patch.helpfulVoterId !== undefined) {
    if (updated.helpfulVoterIds!.includes(patch.helpfulVoterId)) {
      return { review: updated, conflict: true }
    }
    updated.helpfulVoterIds!.push(patch.helpfulVoterId)
    updated.helpfulCount += 1
  }
  if (patch.agentResponse !== undefined) {
    updated.agentResponse = patch.agentResponse.trim().slice(0, 1000)
  }
  if (patch.status) {
    updated.status = patch.status
  }

  if (!(await isPostgresReady())) {
    const store = getStore()
    const idx = store.reviews.findIndex((r) => r.id === id)
    if (idx !== -1) store.reviews[idx] = updated
  } else {
    await ensureDbReady()
    await dbQuery(`UPDATE op_reviews SET status=$1, data=$2::jsonb WHERE id=$3`, [
      updated.status,
      JSON.stringify(updated),
      id,
    ])
  }

  if (patch.status && patch.actorName && patch.actorRole) {
    await appendAuditLog({
      actorName: patch.actorName,
      actorRole: patch.actorRole,
      action: `review_${patch.status}`,
      resource: 'reviews',
      resourceId: String(id),
      summary: `Review #${id} marked ${patch.status}`,
    })
    await recomputeTargetRating(updated.targetType, updated.targetId)
  }
  return { review: updated }
}

export async function getFavorites(userId: number): Promise<number[]> {
  if (!(await isPostgresReady())) {
    return getStore().favoritesByUser[userId] || []
  }
  await ensureDbReady()
  const res = await dbQuery<{ property_id: number }>(
    'SELECT property_id FROM op_favorites WHERE user_id = $1 ORDER BY created_at DESC',
    [userId],
  )
  return res.rows.map((r) => Number(r.property_id))
}

export async function toggleFavoriteRecord(
  userId: number,
  propertyId: number,
): Promise<{ ids: number[]; state: 'added' | 'removed' }> {
  const current = await getFavorites(userId)
  const exists = current.includes(propertyId)
  if (!(await isPostgresReady())) {
    const store = getStore()
    const next = exists ? current.filter((id) => id !== propertyId) : [propertyId, ...current]
    store.favoritesByUser[userId] = next
    return { ids: next, state: exists ? 'removed' : 'added' }
  }
  await ensureDbReady()
  if (exists) {
    await dbQuery('DELETE FROM op_favorites WHERE user_id=$1 AND property_id=$2', [userId, propertyId])
  } else {
    await dbQuery('INSERT INTO op_favorites (user_id, property_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [
      userId,
      propertyId,
    ])
  }
  const ids = await getFavorites(userId)
  return { ids, state: exists ? 'removed' : 'added' }
}

export async function listSavedSearches(): Promise<SavedSearch[]> {
  if (!(await isPostgresReady())) return getStore().savedSearches
  await ensureDbReady()
  const res = await dbQuery<{ data: SavedSearch }>('SELECT data FROM op_saved_searches ORDER BY created_at DESC')
  return res.rows.map((r) => r.data)
}

export async function addSavedSearchRecord(input: Omit<SavedSearch, 'id' | 'createdAt'>): Promise<SavedSearch> {
  const item: SavedSearch = {
    ...input,
    id: await generateNumericId('op_saved_searches'),
    createdAt: new Date().toISOString(),
  }
  if (!(await isPostgresReady())) {
    getStore().savedSearches.unshift(item)
  } else {
    await ensureDbReady()
    await dbQuery(
      `INSERT INTO op_saved_searches (id, customer_id, alerts_enabled, data, created_at) VALUES ($1,$2,$3,$4::jsonb,$5)`,
      [item.id, item.customerId, item.alertsEnabled, JSON.stringify(item), item.createdAt],
    )
  }
  return item
}

export async function deleteSavedSearchRecord(id: number, ownerId: number, isStaff: boolean): Promise<boolean> {
  const list = await listSavedSearches()
  const target = list.find((s) => s.id === id)
  if (!target) return false
  if (!isStaff && target.customerId !== ownerId) return false

  if (!(await isPostgresReady())) {
    const store = getStore()
    store.savedSearches = store.savedSearches.filter((s) => s.id !== id)
    return true
  }
  await ensureDbReady()
  await dbQuery('DELETE FROM op_saved_searches WHERE id = $1', [id])
  return true
}

export async function listNotifications(userId?: number): Promise<NotificationItem[]> {
  if (!(await isPostgresReady())) {
    const all = getStore().notifications
    return userId ? all.filter((n) => n.userId === userId) : all
  }
  await ensureDbReady()
  const res = userId
    ? await dbQuery<{ data: NotificationItem }>(
        'SELECT data FROM op_notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50',
        [userId],
      )
    : await dbQuery<{ data: NotificationItem }>('SELECT data FROM op_notifications ORDER BY created_at DESC LIMIT 50')
  return res.rows.map((r) => r.data)
}

export async function addNotification(input: Omit<NotificationItem, 'id' | 'read' | 'createdAt'>): Promise<NotificationItem> {
  const item: NotificationItem = {
    ...input,
    id: await generateNumericId('op_notifications'),
    read: false,
    createdAt: new Date().toISOString(),
  }
  if (!(await isPostgresReady())) {
    getStore().notifications.unshift(item)
  } else {
    await ensureDbReady()
    await dbQuery(
      `INSERT INTO op_notifications (id, user_id, read, data, created_at) VALUES ($1,$2,$3,$4::jsonb,$5)`,
      [item.id, item.userId, false, JSON.stringify(item), item.createdAt],
    )
  }
  return item
}

export async function markNotificationsRead(userId: number): Promise<void> {
  if (!(await isPostgresReady())) {
    getStore().notifications.forEach((n) => {
      if (n.userId === userId) n.read = true
    })
    return
  }
  await ensureDbReady()
  const items = await listNotifications(userId)
  for (const item of items) {
    if (!item.read) {
      const updated = { ...item, read: true }
      await dbQuery(`UPDATE op_notifications SET read = TRUE, data = $1::jsonb WHERE id = $2`, [
        JSON.stringify(updated),
        item.id,
      ])
    }
  }
}

export async function listAuditLogs(): Promise<AuditLogEntry[]> {
  if (!(await isPostgresReady())) return getStore().auditLogs
  await ensureDbReady()
  const res = await dbQuery('SELECT * FROM op_audit_logs ORDER BY created_at DESC LIMIT 100')
  return res.rows.map((r) => ({
    id: Number(r.id),
    actorName: String(r.actor_name),
    actorRole: r.actor_role as UserRole,
    action: String(r.action),
    resource: String(r.resource),
    resourceId: String(r.resource_id),
    summary: String(r.summary),
    createdAt: new Date(String(r.created_at)).toISOString(),
  }))
}

export async function appendAuditLog(entry: Omit<AuditLogEntry, 'id' | 'createdAt'>): Promise<void> {
  const full: AuditLogEntry = {
    ...entry,
    id: await generateNumericId('op_audit_logs'),
    createdAt: new Date().toISOString(),
  }
  if (!(await isPostgresReady())) {
    getStore().auditLogs.unshift(full)
    return
  }
  await ensureDbReady()
  await dbQuery(
    `INSERT INTO op_audit_logs (id, actor_name, actor_role, action, resource, resource_id, summary, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [full.id, full.actorName, full.actorRole, full.action, full.resource, full.resourceId, full.summary, full.createdAt],
  )
}

export async function listConsentLogs(email?: string): Promise<ConsentLogEntry[]> {
  if (!(await isPostgresReady())) {
    const all = getStore().consentLogs
    return email ? all.filter((c) => c.email.toLowerCase() === email.toLowerCase()) : all
  }
  await ensureDbReady()
  const res = email
    ? await dbQuery('SELECT * FROM op_consent_logs WHERE LOWER(email) = $1 ORDER BY created_at DESC', [
        email.toLowerCase(),
      ])
    : await dbQuery('SELECT * FROM op_consent_logs ORDER BY created_at DESC LIMIT 100')
  return res.rows.map((r) => ({
    id: Number(r.id),
    email: String(r.email),
    purpose: String(r.purpose),
    granted: Boolean(r.granted),
    source: String(r.source),
    createdAt: new Date(String(r.created_at)).toISOString(),
  }))
}

export async function recordConsent(input: {
  email: string
  purpose: string
  granted: boolean
  source: string
}): Promise<void> {
  const id = await generateNumericId('op_consent_logs')
  const createdAt = new Date().toISOString()
  if (!(await isPostgresReady())) {
    getStore().consentLogs.unshift({ id, ...input, createdAt })
    return
  }
  await ensureDbReady()
  await dbQuery(
    `INSERT INTO op_consent_logs (id, email, purpose, granted, source, created_at) VALUES ($1,$2,$3,$4,$5,$6)`,
    [id, input.email.toLowerCase(), input.purpose, input.granted, input.source, createdAt],
  )
}

export async function listAgentApplications(): Promise<AgentApplication[]> {
  if (!(await isPostgresReady())) return getStore().agentApplications
  await ensureDbReady()
  const res = await dbQuery<{ data: AgentApplication }>(
    'SELECT data FROM op_agent_applications ORDER BY created_at DESC',
  )
  return res.rows.map((r) => r.data)
}

export async function submitAgentApplication(input: {
  fullName: string
  email: string
  phone: string
  licenseNumber: string
  agency?: string
  experienceYears: number
  location: string
  bio: string
  passwordHash?: string
}): Promise<AgentApplication> {
  const normEmail = input.email.trim().toLowerCase()
  let userId: number | undefined

  if (input.passwordHash) {
    const existing = await findUserByEmail(normEmail)
    if (!existing) {
      const created = await createUser({
        nameEn: input.fullName,
        email: normEmail,
        phone: input.phone,
        role: 'agent',
        status: 'pending',
        passwordHash: input.passwordHash,
      })
      userId = created.id
    }
  }

  const app: AgentApplication = {
    id: await generateNumericId('op_agent_applications'),
    userId,
    fullName: input.fullName.trim(),
    email: normEmail,
    phone: input.phone.trim(),
    licenseNumber: input.licenseNumber.trim(),
    agency: input.agency?.trim(),
    experienceYears: input.experienceYears,
    location: input.location.trim(),
    bio: input.bio.trim(),
    status: 'pending',
    createdAt: new Date().toISOString(),
  }

  if (!(await isPostgresReady())) {
    getStore().agentApplications.unshift(app)
  } else {
    await ensureDbReady()
    await dbQuery(
      `INSERT INTO op_agent_applications (id, user_id, email, full_name, phone, license_number, status, data, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9)`,
      [app.id, app.userId ?? null, app.email, app.fullName, app.phone, app.licenseNumber, app.status, JSON.stringify(app), app.createdAt],
    )
  }

  await addNotification({
    userId: 1,
    title: { en: `New Agent Application · ${app.fullName}`, ar: `طلب انضمام وسيط جديد · ${app.fullName}` },
    message: {
      en: `${app.fullName} (Licence ${app.licenseNumber}) applied to join Oman Property.`,
      ar: `تقدم ${app.fullName} بطلب انضمام كوسيط مرخص.`,
    },
    type: 'system',
    link: '/dashboard/admin',
  })

  return app
}

export async function reviewAgentApplication(
  id: number,
  decision: 'approved' | 'rejected',
  reviewNote: string | undefined,
  actorName: string,
  actorRole: UserRole,
): Promise<AgentApplication | null> {
  const apps = await listAgentApplications()
  const existing = apps.find((a) => a.id === id)
  if (!existing) return null

  const updated: AgentApplication = { ...existing, status: decision, reviewNote }

  if (!(await isPostgresReady())) {
    const store = getStore()
    const idx = store.agentApplications.findIndex((a) => a.id === id)
    if (idx !== -1) store.agentApplications[idx] = updated
  } else {
    await ensureDbReady()
    await dbQuery(`UPDATE op_agent_applications SET status=$1, data=$2::jsonb WHERE id=$3`, [
      decision,
      JSON.stringify(updated),
      id,
    ])
  }

  if (decision === 'approved') {
    let targetUser = await findUserByEmail(existing.email)
    if (targetUser) {
      if (!(await isPostgresReady())) {
        targetUser.role = 'agent'
        targetUser.status = 'active'
      } else {
        await dbQuery(`UPDATE op_users SET role = 'agent', status = 'active' WHERE id = $1`, [targetUser.id])
      }
    } else {
      targetUser = await createUser({
        nameEn: existing.fullName,
        email: existing.email,
        phone: existing.phone,
        role: 'agent',
        status: 'active',
        passwordHash: '',
      })
    }

    const agents = await listAgents()
    if (!agents.some((ag) => ag.email.toLowerCase() === existing.email.toLowerCase())) {
      const agentId = await generateNumericId('op_agents')
      const slug = existing.fullName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `agent-${agentId}`
      const profile: AgentProfile = {
        id: agentId,
        userId: targetUser.id,
        name: { en: existing.fullName, ar: existing.fullName },
        slug,
        title: { en: 'Licensed Property Advisor', ar: 'مستشار عقاري مرخص' },
        licenseNumber: existing.licenseNumber,
        licenseExpiryDate: '2027-12-31',
        phone: existing.phone,
        whatsapp: existing.phone,
        email: existing.email,
        photo: 'buildings (1)-400x300.webp',
        bio: { en: existing.bio, ar: existing.bio },
        languages: ['English', 'Arabic'],
        specialties: [{ en: 'Residential & ITC Advisory', ar: 'استشارات العقارات السكنية' }],
        areasServed: [{ en: existing.location, ar: existing.location }],
        yearsExperience: existing.experienceYears,
        ratingSummary: { average: 5, count: 0 },
      }
      if (!(await isPostgresReady())) {
        getStore().agents.push(profile)
      } else {
        await dbQuery(
          `INSERT INTO op_agents (id, user_id, slug, email, data) VALUES ($1,$2,$3,$4,$5::jsonb) ON CONFLICT DO NOTHING`,
          [profile.id, profile.userId, profile.slug, profile.email, JSON.stringify(profile)],
        )
      }
    }
  }

  await appendAuditLog({
    actorName,
    actorRole,
    action: `agent_application_${decision}`,
    resource: 'agent-applications',
    resourceId: String(id),
    summary: `Agent application for ${existing.fullName} marked ${decision}`,
  })

  return updated
}

export async function eraseCustomerAccount(
  userId: number,
  actorName: string,
): Promise<{ reference: string; deletionRequestedAt: string } | null> {
  const user = await findUserById(userId)
  if (!user || user.role !== 'customer') return null

  const reference = await nextSequence('DSR')
  const deletionRequestedAt = new Date().toISOString()
  const anonymizedEmail = `erased-${userId}-${Date.now()}@anonymized.local`

  if (!(await isPostgresReady())) {
    const store = getStore()
    const u = store.users.find((x) => x.id === userId)
    if (u) {
      u.name = { en: 'Anonymized Customer', ar: 'عميل مجهول الهوية' }
      u.email = anonymizedEmail
      u.phone = ''
      u.status = 'disabled'
      u.passwordHash = undefined
      u.sessionVersion += 1
      u.deletionRequestedAt = deletionRequestedAt
    }
    delete store.favoritesByUser[userId]
    store.savedSearches = store.savedSearches.filter((s) => s.customerId !== userId)
  } else {
    await ensureDbReady()
    await dbQuery(
      `UPDATE op_users
       SET name_en='Anonymized Customer', name_ar='عميل مجهول الهوية', email=$1, phone='', status='disabled', password_hash=NULL, session_version=session_version+1, deletion_requested_at=$2
       WHERE id=$3`,
      [anonymizedEmail, deletionRequestedAt, userId],
    )
    await dbQuery('DELETE FROM op_favorites WHERE user_id = $1', [userId])
    await dbQuery('DELETE FROM op_saved_searches WHERE customer_id = $1', [userId])
  }

  await appendAuditLog({
    actorName,
    actorRole: 'customer',
    action: 'pdpl_erasure_requested',
    resource: 'users',
    resourceId: reference,
    summary: `Customer #${userId} initiated Oman PDPL account erasure (${reference})`,
  })

  return { reference, deletionRequestedAt }
}

export function getPgPoolSafe() {
  return getPool()
}
