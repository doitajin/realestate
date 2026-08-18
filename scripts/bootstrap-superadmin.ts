import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const watchdog = setTimeout(() => {
  console.error('Bootstrap timed out.')
  process.exit(1)
}, 200000)

async function main() {
  const payload = await getPayload({ config: await config })
  console.log('--- RBAC super admin bootstrap ---')

  const adminEmail = 'admin@realestate.om'

  // Find existing super admin user (by role or isSuperAdmin)
  const existing = await payload.find({
    collection: 'users',
    where: { or: [{ email: { equals: adminEmail } }, { role: { equals: 'super_admin' } }] },
    limit: 1,
  })

  if (existing.totalDocs === 0) {
    await payload.create({
      collection: 'users',
      data: {
        name: 'Site Admin',
        email: adminEmail,
        password: 'Admin@12345',
        role: 'super_admin',
        status: 'active',
        isSuperAdmin: true,
      },
    })
    console.log('Created super admin:', adminEmail, 'with isSuperAdmin=true')
  } else {
    const user = existing.docs[0] as any
    if (!user.isSuperAdmin) {
      await payload.update({
        collection: 'users',
        id: user.id,
        data: { isSuperAdmin: true, role: 'super_admin', status: 'active' },
      })
      console.log('Set isSuperAdmin=true on existing user:', user.email)
    } else {
      console.log('Super admin already bootstrapped:', user.email)
    }
  }

  console.log('--- Done ---')
  process.exit(0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
