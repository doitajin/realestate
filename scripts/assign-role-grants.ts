import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const watchdog = setTimeout(() => {
  console.error('assign-role-grants timed out.')
  process.exit(1)
}, 280000)

// feature codes (must match seeded permission_features)
const MGMT = ['properties', 'projects', 'developers', 'locations', 'amenities', 'agents', 'media']
const CRM = ['leads', 'viewings', 'enquiries', 'favorites', 'saved-searches', 'notifications', 'agent-applications']
const PUBLIC_READ = [...MGMT, 'leads', 'customers']
const SELF = ['favorites', 'saved-searches', 'notifications', 'enquiries', 'viewings']

function pairs(features: string[], actions: string[]) {
  return features.flatMap((f) => actions.map((a) => `${f}.${a}`))
}

const GRANT_SETS: Record<string, Set<string>> = {
  super_admin: new Set(), // filled with ALL below
  admin: new Set(),
  agent: new Set([
    ...pairs(MGMT, ['create', 'read', 'update', 'delete']),
    ...pairs(CRM, ['create', 'read', 'update', 'delete']),
    'users.read',
    'customers.read',
  ]),
  customer: new Set([
    ...pairs(PUBLIC_READ, ['read']),
    ...pairs(SELF, ['create', 'read', 'update', 'delete']),
    'users.read',
    'users.update',
  ]),
}

async function main() {
  const payload = await getPayload({ config: await config })
  console.log('--- Assign role -> permission grants ---')

  const roles = await payload.find({ collection: 'roles', limit: 100, depth: 0 })
  const perms = await payload.find({ collection: 'permissions', limit: 1000, depth: 2 })
  // index permissions by "featureCode.actionCode"
  const permByKey: Record<string, any> = {}
  for (const p of perms.docs as any[]) {
    const f = p.permissionFeature?.code
    const a = p.permissionAction?.code
    if (f && a) permByKey[`${f}.${a}`] = p
  }

  // super_admin & admin get ALL permissions
  const allKeys = Object.keys(permByKey)
  GRANT_SETS.super_admin = new Set(allKeys)
  GRANT_SETS.admin = new Set(allKeys)

  for (const role of roles.docs as any[]) {
    const wanted = GRANT_SETS[role.code]
    if (!wanted) {
      console.log(`No grant set for role ${role.code} — skipping`)
      continue
    }
    const existing = await payload.find({
      collection: 'roles-permissions',
      where: { role: { equals: role.id } },
      limit: 1000,
      depth: 0,
      overrideAccess: true,
    })
    const existingKeys = new Set(
      (existing.docs as any[]).map((r) => {
        const p = permByKey[`${r.permission?.permissionFeature?.code}.${r.permission?.permissionAction?.code}`]
        return p ? `${p.permissionFeature?.code}.${p.permissionAction?.code}` : null
      }).filter(Boolean) as string[],
    )

    let added = 0
    for (const key of wanted) {
      const perm = permByKey[key]
      if (!perm) continue
      if (existingKeys.has(key)) continue
      await payload.create({
        collection: 'roles-permissions',
        data: { role: role.id, permission: perm.id, enabled: true },
        overrideAccess: true,
      })
      added++
    }
    console.log(`Role ${role.code}: +${added} grants (total wanted ${wanted.size})`)
  }

  console.log('--- Done ---')
  process.exit(0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
