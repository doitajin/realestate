import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import type { Config, SanitizedCollectionConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import { seoPlugin } from '@payloadcms/plugin-seo'
import { payloadPluginRBAC } from '@zealamic/payload-plugin-rbac'
import { multiProviderS3Plugin } from '@/storage/multiProviderS3Plugin'
import { mcpPlugin } from '@payloadcms/plugin-mcp'
import { payloadAiPlugin } from '@mvriu5/payload-ai'
import { AI_PROVIDERS, AI_PROVIDER_LABELS, DEFAULT_MODELS } from '@/lib/ai/models'
import { en as rbacEn } from './i18n/payload/en'
import { ar as rbacAr } from './i18n/payload/ar'
import nodemailer from 'nodemailer'

import { Users } from './collections/Users'
import { isSuperAdmin } from './access'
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
// Storage: multi-provider S3 driven by Site Settings (admin UI)
// ─────────────────────────────────────────────────────────────
// The provider + credentials are configured in the `site-settings` global
// (Storage tab). `multiProviderS3Plugin` binds a custom adapter on `media` with
// local storage kept ON; the adapter pushes to S3 only when a provider is
// configured, otherwise media stays on local disk (the project default).
// See PHASED_PLAN_S3_STORAGE.md.
const storagePlugin = multiProviderS3Plugin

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
      mcp: {
        resources: [
          {
            name: 'market-snapshot',
            title: 'Market Snapshot',
            description:
              'Live counts of published, publicly-visible properties grouped by location and purpose (sale/rent).',
            uri: 'market://snapshot',
            mimeType: 'application/json',
            handler: async (_uri: string, req: any) => {
              const payload = req?.payload
              if (!payload) {
                return {
                  contents: [
                    { uri: 'market://snapshot', text: JSON.stringify({ error: 'payload unavailable' }), mimeType: 'application/json' },
                  ],
                }
              }
              const { docs } = await payload.find({
                collection: 'properties',
                where: { status: { equals: 'published' }, visibility: { equals: 'public' } },
                limit: 0,
                depth: 0,
                locale: 'en',
              })
              const byLocationPurpose: Record<string, number> = {}
              for (const p of docs as Array<Record<string, any>>) {
                const loc =
                  p.location?.name && typeof p.location.name === 'string'
                    ? p.location.name
                    : (p.location?.name?.en as string) || 'Unknown'
                const purpose = p.purpose || 'unknown'
                const key = `${loc} :: ${purpose}`
                byLocationPurpose[key] = (byLocationPurpose[key] || 0) + 1
              }
              const body = {
                total: docs.length,
                byLocationPurpose,
                generatedAt: new Date().toISOString(),
              }
              return {
                contents: [
                  { uri: 'market://snapshot', text: JSON.stringify(body, null, 2), mimeType: 'application/json' },
                ],
              }
            },
          },
        ],
      },
    })
  : undefined

// ─────────────────────────────────────────────────────────────
// Payload AI: CENTRALIZED mode (docs/Central-AI-Configuration-Plan.md)
// ─────────────────────────────────────────────────────────────
// Payload AI: CENTRALIZED mode (docs/Central-AI-Configuration-Plan.md)
// ─────────────────────────────────────────────────────────────
// Single source of truth = the `ai` group in the `site-settings` global
// (provider + model + apiKey, super_admin only). The plugin runs in managed mode
// with exactly ONE provider and ONE model resolved from the central config, so
// the per-document AI UI shows no model picker — the central model applies to
// every page automatically. The apiKey is left undefined so the plugin resolves
// it per-request from `process.env.<PROVIDER>_API_KEY`, which `syncAIEnv()` keeps
// in sync with the database global (live, no redeploy).
//
// Central provider/model are read from the env bridge (AI_PROVIDER / AI_MODEL),
// which `syncAIEnv` populates from site-settings.ai at onInit and on every save.
// NOTE: the plugin uses `claude` for Anthropic, while our config uses `anthropic`.
// Boot-time capture: the plugin's providers array (id + model) is fixed when the
// config is built, so a provider/model change applies to this plugin on the next
// boot; the API key is read per request from process.env.<PROVIDER>_API_KEY and
// therefore applies live. The customer chatbot + assistant resolve through
// getAISettings() and apply provider/model/key changes immediately.
const CENTRAL_PROVIDER_MAP: Record<string, string> = {
  google: 'google',
  openai: 'openai',
  anthropic: 'claude',
  mistral: 'mistral',
  openrouter: 'openrouter',
}
const centralProvider =
  (process.env.AI_PROVIDER as (typeof AI_PROVIDERS)[number]) || 'google'
const pluginProvider = CENTRAL_PROVIDER_MAP[centralProvider] || 'google'
const centralModel = process.env.AI_MODEL || DEFAULT_MODELS[centralProvider]
const centralLabel =
  AI_PROVIDER_LABELS[centralProvider as (typeof AI_PROVIDERS)[number]] || centralProvider

const aiPlugin = payloadAiPlugin({
  // Managed mode: a single central provider/model. This hides any per-page model
  // choice — model is selected ONLY in Site Settings → AI.
  providers: [
    {
      id: centralProvider,
      label: centralLabel,
      provider: pluginProvider as any,
      apiKey: undefined, // resolved per-request from process.env.<PROVIDER>_API_KEY
      models: [{ label: centralModel, value: centralModel }],
      defaultModel: centralModel,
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
  onInit: async (payload) => {
    // Bridge the database AI configuration into process.env so the
    // @mvriu5/payload-ai plugin (which reads <PROVIDER>_API_KEY per request)
    // uses the live central config on boot. No redeploy required (rules #2/#12).
    // Pass the live payload instance to avoid re-entrant initialization.
    const { syncAIEnv } = await import('@/lib/ai/config')
    syncAIEnv(payload)
  },
})
