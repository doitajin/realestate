import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import { seoPlugin } from '@payloadcms/plugin-seo'
import { payloadPluginRBAC } from '@zealamic/payload-plugin-rbac'
import { s3Storage } from '@payloadcms/storage-s3'
import { mcpPlugin } from '@payloadcms/plugin-mcp'
import { payloadAiPlugin } from '@mvriu5/payload-ai'
import { en as rbacEn } from './i18n/payload/en'
import { ar as rbacAr } from './i18n/payload/ar'
import nodemailer from 'nodemailer'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { PropertyTypes } from './collections/PropertyTypes'
import { PropertySubtypes } from './collections/PropertySubtypes'
import { Locations } from './collections/Locations'
import { Amenities } from './collections/Amenities'
import { AmenityCategories } from './collections/AmenityCategories'
import { Features } from './collections/Features'
import { FeatureCategories } from './collections/FeatureCategories'
import { Utilities } from './collections/Utilities'
import { DocumentTypes } from './collections/DocumentTypes'
import { PropertyCustomFields } from './collections/PropertyCustomFields'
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
import { LeadActivities } from './collections/LeadActivities'
import { FollowUps } from './collections/FollowUps'
import { AgentAvailability } from './collections/AgentAvailability'
import { AuditLogs } from './collections/AuditLogs'
import { FeatureFlags } from './collections/FeatureFlags'
import { SiteSettings } from './globals/SiteSettings'
import { SeoSettings } from './globals/SeoSettings'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

// Real SMTP transport only when configured; otherwise a console adapter so
// Payload init never throws in local dev / CI (the .env.example reserves
// SMTP_*/WHATSAPP_*/MAP_* for runtime configuration).
const smtpConfigured = Boolean(
  process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD && process.env.SMTP_FROM,
)

const emailAdapter = smtpConfigured
  ? ({ payload }: { payload: any }) => {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT ?? 587),
        secure: process.env.SMTP_SECURE === 'true' || Number(process.env.SMTP_PORT ?? 587) === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASSWORD,
        },
      })
      return {
        name: 'smtp',
        defaultFromAddress: process.env.SMTP_FROM as string,
        defaultFromName: 'RealEstate Oman',
        sendEmail: async (message: any) => {
          return transporter.sendMail({
            from: process.env.SMTP_FROM,
            to: message.to,
            subject: message.subject,
            html: message.html,
            text: message.text,
          })
        },
      }
    }
  : undefined

// ─────────────────────────────────────────────────────────────
// Storage: S3 (env-gated, local disk fallback)
// ─────────────────────────────────────────────────────────────
const s3Enabled = Boolean(
  process.env.S3_BUCKET && process.env.S3_ACCESS_KEY && process.env.S3_SECRET_KEY,
)

const storagePlugin = s3Enabled
  ? s3Storage({
      collections: { media: { prefix: 'media' } },
      bucket: process.env.S3_BUCKET as string,
      config: {
        credentials: {
          accessKeyId: process.env.S3_ACCESS_KEY as string,
          secretAccessKey: process.env.S3_SECRET_KEY as string,
        },
        region: process.env.S3_REGION || 'us-east-1',
        endpoint: process.env.S3_ENDPOINT || undefined,
        forcePathStyle: Boolean(process.env.S3_ENDPOINT),
      },
    })
  : undefined

// ─────────────────────────────────────────────────────────────
// MCP: read-only CMS resources for AI/MCP clients (env-gated)
// ─────────────────────────────────────────────────────────────
const mcpEnabled = process.env.MCP_ENABLED === 'true'

const mcpCollections = (process.env.MCP_COLLECTIONS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean) as Array<'properties' | 'projects' | 'developers' | 'enquiries' | 'media' | 'users'>

const mcpPluginInstance = mcpEnabled
  ? mcpPlugin({
      collections: mcpCollections.reduce<Record<string, { enabled: { find: boolean } }>>(
        (acc, slug) => {
          acc[slug] = { enabled: { find: true } }
          return acc
        },
        {},
      ),
      globals: {
        'site-settings': { enabled: { find: true, update: false } },
        'seo-settings': { enabled: { find: true, update: false } },
      },
    })
  : undefined

// ─────────────────────────────────────────────────────────────
// Payload AI: admin assistant (Google Gemini, centrally keyed)
// ─────────────────────────────────────────────────────────────
const aiEnabled = Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY)

const aiPlugin = aiEnabled
  ? payloadAiPlugin({
      allowUserApiKeys: process.env.ALLOW_USER_AI_KEYS === 'true',
      providers: [
        {
          id: 'google',
          label: 'Google Gemini',
          provider: 'google',
          apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY as string,
          defaultModel: process.env.GOOGLE_GENERATIVE_AI_MODEL || 'gemini-2.5-flash',
          models: [{ label: 'Gemini 2.5 Flash', value: 'gemini-2.5-flash' }],
        },
      ],
      collections: {
        properties: { read: true, create: true, update: true, delete: false },
        projects: { read: true, create: true, update: true, delete: false },
        developers: { read: true, create: true, update: true, delete: false },
        enquiries: { read: true, update: true, delete: false },
        media: { read: true, update: true },
      },
      generateFields: true,
      aiInput: true,
      translate: true,
      maxOutputTokens: 1200,
      maxTokenUsage: { type: 'user', perDay: 50_000, perWeek: 250_000 },
    })
  : undefined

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
  ...(storagePlugin ? [storagePlugin] : []),
  ...(mcpPluginInstance ? [mcpPluginInstance] : []),
  ...(aiPlugin ? [aiPlugin] : []),
]

// S3 / MCP / AI plugins above are env-gated; when their env vars are unset the
// project keeps its current local-only behavior (local disk media, no MCP, no AI).

export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000',
  email: emailAdapter,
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
    PropertySubtypes,
    Locations,
    Amenities,
    AmenityCategories,
    Features,
    FeatureCategories,
    Utilities,
    DocumentTypes,
    PropertyCustomFields,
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
    LeadActivities,
    FollowUps,
    AgentAvailability,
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
