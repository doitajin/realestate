import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const watchdog = setTimeout(() => {
  console.error('assign-rbac-roles timed out.')
  process.exit(1)
}, 280000)

const ROLE_MAP: Record<string, string> = {
  super_admin: 'super_admin',
  admin: 'admin',
  agent: 'agent',
  customer: 'customer',
}

async function main() {
  const payload = await getPayload({ config: await config })
  console.log('--- Link users to plugin roles ---')

  const users = await payload.find({ collection: 'users', limit: 1000, depth: 0 })
  let linked = 0
  for (const u of users.docs as any[]) {
    const target = ROLE_MAP[u.role]
    if (!target) {
      console.log(`Skip user ${u.email}: unknown role ${u.role}`)
      continue
    }
    const roleDoc = await payload.find({
      collection: 'roles',
      where: { code: { equals: target } },
      limit: 1,
      depth: 0,
    })
    if (roleDoc.totalDocs === 0) {
      console.log(`No plugin role for code ${target}`)
      continue
    }
    const roleId = roleDoc.docs[0].id
    const currentRoles = Array.isArray(u.roles) ? u.roles.map((r: any) => (typeof r === 'object' ? r.id : r)) : []
    const needsUpdate =
      currentRoles.length === 0 ||
      u.is_super_admin !== (u.role === 'super_admin')
    if (needsUpdate) {
      await payload.update({
        collection: 'users',
        id: u.id,
        data: {
          roles: [roleId],
          isSuperAdmin: u.role === 'super_admin',
        } as any,
      })
      linked++
    }
  }
  console.log(`Linked/updated ${linked} users.`)
  console.log('--- Done ---')
  process.exit(0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
