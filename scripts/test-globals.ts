import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

process.env.NODE_ENV = 'development'
const payload = await getPayload({ config })

console.log('--- Testing seo-settings ---')
try {
  const seo = await payload.findGlobal({
    slug: 'seo-settings',
    overrideAccess: true,
  })
  console.log('SEO (overrideAccess: true):', seo)
} catch (e) {
  console.error('SEO error (overrideAccess: true):', e)
}

try {
  const user = await payload.find({
    collection: 'users',
    where: { role: { equals: 'super_admin' } },
    limit: 1,
  })
  const superAdmin = user.docs[0]
  console.log('Testing with superAdmin:', superAdmin?.email)
  const seoWithUser = await payload.findGlobal({
    slug: 'seo-settings',
    overrideAccess: false,
    user: superAdmin,
  })
  console.log('SEO with superAdmin:', seoWithUser)
} catch (e) {
  console.error('SEO with user error:', e)
}

console.log('--- Testing site-settings ---')
try {
  const site = await payload.findGlobal({
    slug: 'site-settings',
    overrideAccess: true,
  })
  console.log('SiteSettings (overrideAccess: true):', Boolean(site))
} catch (e) {
  console.error('SiteSettings error:', e)
}

process.exit(0)
