import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { initReq } from '../node_modules/@payloadcms/next/dist/utilities/initReq.js'
import { getVisibleEntities } from '../node_modules/@payloadcms/ui/dist/utilities/getVisibleEntities.js'
import { renderDocument } from '../node_modules/@payloadcms/next/dist/views/Document/index.js'

async function trace() {
  process.env.NODE_ENV = 'development'
  process.env.PAYLOAD_DB_PUSH = 'false'
  const payload = await getPayload({ config })

  // 1. Get the real token by logging in
  const loginRes = await fetch('http://localhost:3000/api/users/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@realestate.om', password: 'Admin@12345' }),
  })
  const setCookie = loginRes.headers.get('set-cookie') || ''
  const token = setCookie.split(';').find(c => c.trim().startsWith('payload-token='))?.trim().split('=')[1]
  console.log('Got token for admin@realestate.om:', Boolean(token))

  // 2. Call initReq exactly as RootPage does
  const {
    cookies,
    locale,
    permissions,
    req,
  } = await initReq({
    configPromise: payload.config,
    importMap: payload.importMap,
    key: 'initPage',
    overrides: {
      fallbackLocale: false,
      req: {
        headers: new Headers({
          'Cookie': `payload-token=${token}`,
          'Authorization': `JWT ${token}`,
        }),
        query: {},
      },
      urlSuffix: '/admin/globals/seo-settings',
    },
  })

  console.log('initReq user:', req.user?.email, 'role:', req.user?.role)
  console.log('initReq permissions.canAccessAdmin:', permissions?.canAccessAdmin)

  // 3. getVisibleEntities
  const visibleEntities = getVisibleEntities({ req })
  console.log('visibleEntities.globals:', visibleEntities?.globals)
  console.log('Is seo-settings in visibleEntities.globals?', visibleEntities?.globals?.includes('seo-settings'))

  // 4. Try renderDocument
  const globalConfig = payload.config.globals.find(g => g.slug === 'seo-settings')
  try {
    const rendered = await renderDocument({
      disableActions: false,
      documentSubViewType: undefined,
      drawerSlug: undefined,
      importMap: payload.importMap,
      initialData: undefined,
      initPageResult: {
        collectionConfig: undefined,
        docID: undefined,
        globalConfig,
        locale,
        permissions,
        req,
        visibleEntities,
      },
      overrideEntityVisibility: false,
      params: { segments: ['globals', 'seo-settings'] },
      searchParams: {},
      viewType: 'document',
    })
    console.log('renderDocument SUCCEEDED! Has Document:', Boolean(rendered?.Document))
  } catch (err) {
    console.error('renderDocument FAILED with error:', err.message, err.stack)
  }

  process.exit(0)
}

trace().catch(e => {
  console.error('Fatal:', e)
  process.exit(1)
})
