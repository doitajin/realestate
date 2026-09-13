import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const watchdog = setTimeout(() => {
  console.error('RBAC seed timed out.')
  process.exit(1)
}, 280000)

const FEATURES = [
  'properties',
  'projects',
  'developers',
  'locations',
  'amenities',
  'agents',
  'media',
  'users',
  'customers',
  'leads',
  'viewings',
  'enquiries',
  'favorites',
  'saved-searches',
  'notifications',
  'agent-applications',
  'settings',
  'roles',
  'permissions',
]

const ACTIONS = ['create', 'read', 'update', 'delete', 'publish', 'assign', 'export']

const ROLES = [
  { code: 'super_admin', name: 'Super Admin', dataScope: 'all' as const, description: 'Full access to everything.' },
  { code: 'admin', name: 'Admin', dataScope: 'all' as const, description: 'Administrative access across the platform.' },
  { code: 'agent', name: 'Agent', dataScope: 'assigned_only' as const, description: 'Manages own listings, leads and viewings.' },
  { code: 'customer', name: 'Customer', dataScope: 'assigned_only' as const, description: 'Manages own profile, favorites and saved searches.' },
]

async function ensureUnique(
  payload: any,
  slug: string,
  code: string,
  data: Record<string, unknown>,
) {
  const existing = await payload.find({
    collection: slug,
    where: { code: { equals: code } },
    limit: 1,
  })
  if (existing.totalDocs > 0) return existing.docs[0]
  return payload.create({ collection: slug, data })
}

async function main() {
  const payload = await getPayload({ config: await config })
  console.log('--- RBAC seed ---')

  console.log('Seeding permission_features...')
  const featureDocs: Record<string, any> = {}
  for (let i = 0; i < FEATURES.length; i++) {
    const doc = await ensureUnique(payload, 'permission-features', FEATURES[i], {
      code: FEATURES[i],
      sortOrder: i,
      status: 'active',
    })
    featureDocs[FEATURES[i]] = doc
  }

  console.log('Seeding permission_actions...')
  const actionDocs: Record<string, any> = {}
  for (let i = 0; i < ACTIONS.length; i++) {
    const doc = await ensureUnique(payload, 'permission-actions', ACTIONS[i], {
      code: ACTIONS[i],
      sortOrder: i,
      type: 'main',
      status: 'active',
    })
    actionDocs[ACTIONS[i]] = doc
  }

  console.log('Seeding permissions (feature x action)...')
  let permCount = 0
  for (const f of FEATURES) {
    for (const a of ACTIONS) {
      const existing = await payload.find({
        collection: 'permissions',
        where: {
          and: [
            { permissionFeature: { equals: featureDocs[f].id } },
            { permissionAction: { equals: actionDocs[a].id } },
          ],
        },
        limit: 1,
      })
      if (existing.totalDocs === 0) {
        await payload.create({
          collection: 'permissions',
          data: {
            name: `${f}.${a}`,
            permissionFeature: featureDocs[f].id,
            permissionAction: actionDocs[a].id,
            status: 'active',
          },
        })
        permCount++
      }
    }
  }
  console.log(`Created ${permCount} new permission rows.`)

  console.log('Seeding roles...')
  for (const r of ROLES) {
    const existing = await payload.find({
      collection: 'roles',
      where: { code: { equals: r.code } },
      limit: 1,
    })
    if (existing.totalDocs === 0) {
      await payload.create({
        collection: 'roles',
        data: {
          code: r.code,
          name: r.name,
          description: r.description,
          dataScope: r.dataScope,
          status: 'active',
        },
      })
      console.log('Created role:', r.code)
    } else {
      console.log('Role exists:', r.code)
    }
  }

  console.log('--- RBAC seed done ---')
  process.exit(0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
