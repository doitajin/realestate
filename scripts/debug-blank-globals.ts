import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { getDocumentData } from '../node_modules/@payloadcms/next/dist/views/Document/getDocumentData.js'
import { getDocumentPermissions } from '../node_modules/@payloadcms/next/dist/views/Document/getDocumentPermissions.js'
import { getIsLocked } from '../node_modules/@payloadcms/next/dist/views/Document/getIsLocked.js'
import { getDocPreferences } from '../node_modules/@payloadcms/next/dist/views/Document/getDocPreferences.js'
import { getVersions } from '../node_modules/@payloadcms/next/dist/views/Document/getVersions.js'
import { buildFormState } from '@payloadcms/ui/utilities/buildFormState'
import { getDocumentView } from '../node_modules/@payloadcms/next/dist/views/Document/getDocumentView.js'
import { renderDocumentSlots } from '../node_modules/@payloadcms/next/dist/views/Document/renderDocumentSlots.js'
import { handleLivePreview, handlePreview } from '../node_modules/@payloadcms/ui/dist/exports/rsc/index.js'
import { getVisibleEntities } from '../node_modules/@payloadcms/ui/dist/utilities/getVisibleEntities.js'

async function test() {
  process.env.NODE_ENV = 'development'
  const payload = await getPayload({ config })
  const sanitizedConfig = payload.config

  // Find super_admin user
  const users = await payload.find({
    collection: 'users',
    where: { role: { equals: 'super_admin' } },
    limit: 1,
  })
  const user = users.docs[0]
  console.log('Testing with user:', user.email, 'role:', user.role)

  const globalConfig = sanitizedConfig.globals.find(g => g.slug === 'seo-settings')
  console.log('Found globalConfig:', Boolean(globalConfig))

  const fakeReq: any = {
    payload,
    user,
    locale: { code: 'en' },
    i18n: {
      t: (k: string) => k,
      dateFNSKey: 'enUS',
      translations: {},
    },
    transactionID: undefined,
  }

  // 1. Check getVisibleEntities
  console.log('\n--- 1. getVisibleEntities ---')
  const visible = getVisibleEntities({ req: fakeReq })
  console.log('visible.globals contains seo-settings?', visible.globals.includes('seo-settings'))
  console.log('visible.globals contains site-settings?', visible.globals.includes('site-settings'))
  console.log('all visible globals:', visible.globals)

  // 2. Check getDocumentData
  console.log('\n--- 2. getDocumentData ---')
  try {
    const doc = await getDocumentData({
      id: undefined,
      collectionSlug: undefined,
      globalSlug: 'seo-settings',
      locale: { code: 'en' },
      payload,
      req: fakeReq,
      segments: ['globals', 'seo-settings'],
      user,
    })
    console.log('getDocumentData result:', doc)
  } catch (e: any) {
    console.error('getDocumentData threw:', e)
  }

  // 3. Check getDocumentPermissions
  console.log('\n--- 3. getDocumentPermissions ---')
  let docPerms: any
  try {
    const res = await getDocumentPermissions({
      id: undefined,
      collectionConfig: undefined,
      data: { robots: 'index, follow' },
      globalConfig,
      req: fakeReq,
    })
    docPerms = res.docPermissions
    console.log('getDocumentPermissions result:', res)
  } catch (e: any) {
    console.error('getDocumentPermissions threw:', e)
  }

  // 4. Check getIsLocked
  console.log('\n--- 4. getIsLocked ---')
  try {
    const locked = await getIsLocked({
      id: undefined,
      collectionConfig: undefined,
      globalConfig,
      isEditing: true,
      req: fakeReq,
    })
    console.log('getIsLocked result:', locked)
  } catch (e: any) {
    console.error('getIsLocked threw:', e)
  }

  // 5. Check buildFormState
  console.log('\n--- 5. buildFormState ---')
  try {
    const formState = await buildFormState({
      id: undefined,
      collectionSlug: undefined,
      data: { robots: 'index, follow' },
      docPermissions: docPerms,
      docPreferences: undefined,
      fallbackLocale: false,
      globalSlug: 'seo-settings',
      locale: 'en',
      operation: 'update',
      readOnly: false,
      renderAllFields: true,
      req: fakeReq,
      schemaPath: 'seo-settings',
      skipValidation: true,
    })
    console.log('buildFormState keys:', Object.keys(formState?.state || {}))
  } catch (e: any) {
    console.error('buildFormState threw:', e)
  }

  // 6. Check getDocumentView
  console.log('\n--- 6. getDocumentView ---')
  try {
    const view = getDocumentView({
      collectionConfig: undefined,
      config: sanitizedConfig,
      docPermissions: docPerms,
      globalConfig,
      routeSegments: ['globals', 'seo-settings'],
    })
    console.log('getDocumentView result:', view?.View ? 'View found' : 'No View', 'key:', view?.viewKey)
  } catch (e: any) {
    console.error('getDocumentView threw:', e)
  }

  // 7. Check handleLivePreview & handlePreview
  console.log('\n--- 7. handleLivePreview & handlePreview ---')
  try {
    const lp = await handleLivePreview({
      collectionSlug: undefined,
      config: sanitizedConfig,
      data: { robots: 'index, follow' },
      globalSlug: 'seo-settings',
      operation: 'update',
      req: fakeReq,
    })
    console.log('handleLivePreview:', lp)
  } catch (e: any) {
    console.error('handleLivePreview threw:', e)
  }

  process.exit(0)
}

test().catch(e => {
  console.error('Test script crashed:', e)
  process.exit(1)
})
