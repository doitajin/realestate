import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { getVisibleEntities } from '../node_modules/@payloadcms/ui/dist/utilities/getVisibleEntities.js'
import { getDocumentData } from '../node_modules/@payloadcms/next/dist/views/Document/getDocumentData.js'
import { getDocumentPermissions } from '../node_modules/@payloadcms/next/dist/views/Document/getDocumentPermissions.js'

async function check() {
  process.env.NODE_ENV = 'development'
  process.env.PAYLOAD_DB_PUSH = 'false'
  const payload = await getPayload({ config })
  
  // Find agent1@realestate.om
  const res = await payload.find({
    collection: 'users',
    where: { email: { equals: 'agent1@realestate.om' } },
  })
  const user = res.docs[0]
  console.log('Testing with user:', user.email, 'role:', user.role)

  const fakeReq = {
    payload,
    user,
    locale: { code: 'en' },
    i18n: { t: (k) => k },
  }

  // Check 1: visibleEntities
  const visible = getVisibleEntities({ req: fakeReq })
  console.log('1. visible.globals has seo-settings?', visible.globals.includes('seo-settings'))
  console.log('   visible.globals:', visible.globals)

  // Check 2: getDocumentData
  const doc = await getDocumentData({
    globalSlug: 'seo-settings',
    locale: { code: 'en' },
    payload,
    req: fakeReq,
    segments: ['globals', 'seo-settings'],
    user,
  })
  console.log('2. getDocumentData returned doc?', Boolean(doc), doc)

  // Check 3: getDocumentPermissions
  const globalConfig = payload.config.globals.find(g => g.slug === 'seo-settings')
  const perms = await getDocumentPermissions({
    globalConfig,
    data: doc,
    req: fakeReq,
  })
  console.log('3. docPermissions:', perms?.docPermissions)

  process.exit(0)
}

check()
