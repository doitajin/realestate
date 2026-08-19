import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import { seoPlugin } from '@payloadcms/plugin-seo'
import { payloadPluginRBAC } from '@zealamic/payload-plugin-rbac'
import { en as rbacEn } from './i18n/payload/en'
import { ar as rbacAr } from './i18n/payload/ar'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { PropertyTypes } from './collections/PropertyTypes'
import { Locations } from './collections/Locations'
import { Amenities } from './collections/Amenities'
import { Agents } from './collections/Agents'
import { Developers } from './collections/Developers'
import { Projects } from './collections/Projects'
import { Properties } from './collections/Properties'
import { Enquiries } from './collections/Enquiries'
import { ViewingRequests } from './collections/ViewingRequests'
import { Favorites } from './collections/Favorites'
import { SavedSearches } from './collections/SavedSearches'
import { Notifications } from './collections/Notifications'
import { AgentApplications } from './collections/AgentApplications'
import { AuditLogs } from './collections/AuditLogs'
import { FeatureFlags } from './collections/FeatureFlags'
import { SiteSettings } from './globals/SiteSettings'
import { SeoSettings } from './globals/SeoSettings'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const plugins = [
  seoPlugin({
    collections: ['properties', 'projects', 'developers'],
    generateTitle: ({ doc }) => {
      const title = typeof doc.title === 'string' ? doc.title : (doc.title as { en?: string })?.en
      return `Real Estate${title ? ` | ${title}` : ''}`
    },
    generateURL: ({ doc, collectionSlug }) => {
      const slug = (doc as { slug?: string }).slug
      if (!slug) return ''
      if (collectionSlug === 'properties') return `/properties/${slug}`
      if (collectionSlug === 'projects') return `/projects/${slug}`
      return `/${slug}`
    },
  }),
  payloadPluginRBAC({
    autoModifyUsersCollection: true,
    targetCollections: [],
    translations: {
      en: rbacEn,
      ar: rbacAr,
    },
  }),
]

// Only enable S3 storage when configured, otherwise use local disk storage.
if (process.env.S3_BUCKET && process.env.S3_ACCESS_KEY) {
  // S3 storage is configured via @payloadcms/storage-s3 in production.
  // Local disk storage is used by default for development.
}

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  i18n: {
    translations: {
      en: rbacEn,
      ar: rbacAr,
    },
  },
  localization: {
    locales: [
      { label: 'English', code: 'en' },
      { label: 'Arabic', code: 'ar' },
    ],
    defaultLocale: 'en',
    fallbackLocale: 'en',
  } as any,
  collections: [
    Users,
    Media,
    PropertyTypes,
    Locations,
    Amenities,
    Agents,
    Developers,
    Projects,
    Properties,
    Enquiries,
    ViewingRequests,
    Favorites,
    SavedSearches,
    Notifications,
    AgentApplications,
    AuditLogs,
    FeatureFlags,
  ],
  globals: [SiteSettings, SeoSettings],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
    push: process.env.NODE_ENV !== 'production',
  }),
  sharp,
  plugins: plugins as any,
})
