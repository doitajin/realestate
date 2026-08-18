import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import { seoPlugin } from '@payloadcms/plugin-seo'
import { payloadPluginRBAC } from '@zealamic/payload-plugin-rbac'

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
      en: {
        components: {
          rolePermissionMatrix: {
            title: 'Permission Matrix',
            featuresLabel: 'Features',
            actionsLabel: 'Actions',
            'viewInUpdateScreenOnly': { label: 'View only on update screen' },
            search: { placeholder: 'Search features…', noResults: 'No matching features' },
            loading: { placeholder: 'Loading…' },
            error: { placeholder: 'Failed to load permission matrix' },
            actions: {
              create: 'Create',
              read: 'Read',
              update: 'Update',
              delete: 'Delete',
              publish: 'Publish',
              assign: 'Assign',
              export: 'Export',
            },
            features: {
              properties: 'Properties',
              projects: 'Projects',
              developers: 'Developers',
              locations: 'Locations',
              amenities: 'Amenities',
              agents: 'Agents',
              media: 'Media',
              users: 'Users',
              customers: 'Customers',
              leads: 'Leads',
              viewings: 'Viewings',
              enquiries: 'Enquiries',
              favorites: 'Favorites',
              'saved-searches': 'Saved Searches',
              notifications: 'Notifications',
              'agent-applications': 'Agent Applications',
              settings: 'Settings',
              roles: 'Roles',
              permissions: 'Permissions',
            },
          },
        },
        collections: {
          roles: { labels: { plural: 'Roles', singular: 'Role' } },
          permissions: { labels: { plural: 'Permissions', singular: 'Permission' } },
          permissionFeatures: { labels: { plural: 'Permission Features', singular: 'Permission Feature' } },
          permissionActions: { labels: { plural: 'Permission Actions', singular: 'Permission Action' } },
        },
      },
      ar: {
        components: {
          rolePermissionMatrix: {
            title: 'مصفوفة الصلاحيات',
            featuresLabel: 'الميزات',
            actionsLabel: 'الإجراءات',
            'viewInUpdateScreenOnly': { label: 'عرض فقط في شاشة التحديث' },
            search: { placeholder: 'ابحث عن الميزات…', noResults: 'لا توجد ميزات مطابقة' },
            loading: { placeholder: 'جارٍ التحميل…' },
            error: { placeholder: 'تعذر تحميل مصفوفة الصلاحيات' },
            actions: {
              create: 'إنشاء',
              read: 'قراءة',
              update: 'تحديث',
              delete: 'حذف',
              publish: 'نشر',
              assign: 'تعيين',
              export: 'تصدير',
            },
            features: {
              properties: 'العقارات',
              projects: 'المشاريع',
              developers: 'المطورون',
              locations: 'المواقع',
              amenities: 'المرافق',
              agents: 'الوكلاء',
              media: 'الوسائط',
              users: 'المستخدمون',
              customers: 'العملاء',
              leads: 'العملاء المحتملون',
              viewings: 'المعاينات',
              enquiries: 'الاستفسارات',
              favorites: 'المفضلة',
              'saved-searches': 'عمليات البحث المحفوظة',
              notifications: 'الإشعارات',
              'agent-applications': 'طلبات الوكالة',
              settings: 'الإعدادات',
              roles: 'الأدوار',
              permissions: 'الصلاحيات',
            },
          },
        },
        collections: {
          roles: { labels: { plural: 'الأدوار', singular: 'دور' } },
          permissions: { labels: { plural: 'الصلاحيات', singular: 'صلاحية' } },
          permissionFeatures: { labels: { plural: 'ميزات الصلاحيات', singular: 'ميزة صلاحية' } },
          permissionActions: { labels: { plural: 'إجراءات الصلاحيات', singular: 'إجراء صلاحية' } },
        },
      },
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
