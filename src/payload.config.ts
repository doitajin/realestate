import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import type { Config, SanitizedConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import { seoPlugin } from '@payloadcms/plugin-seo'
import { payloadPluginRBAC } from '@zealamic/payload-plugin-rbac'
import { multiProviderS3Plugin } from '@/storage/multiProviderS3Plugin'
import { mcpPlugin } from '@payloadcms/plugin-mcp'
import { payloadAiPlugin, PayloadAiPluginLexicalEditorFeature } from '@ai-stack/payloadcms'
import { centralGenerationModels } from '@/lib/ai/pluginModel'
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
import { NotificationTemplates } from './collections/NotificationTemplates'
import { SiteSettings } from './globals/SiteSettings'
import { SeoSettings } from './globals/SeoSettings'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

// Real SMTP transport only when configured; otherwise a console adapter so
// Payload init never throws in local dev / CI (the .env.example reserves
// SMTP_*/WHATSAPP_*/MAP_* for runtime configuration).
const smtpConfigured = Boolean(
  process.env.SMTP_HOST &&
  process.env.SMTP_USER &&
  process.env.SMTP_PASSWORD &&
  process.env.SMTP_FROM,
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
  .filter(Boolean) as Array<
  'properties' | 'projects' | 'developers' | 'enquiries' | 'media' | 'users'
>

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
                    {
                      uri: 'market://snapshot',
                      text: JSON.stringify({ error: 'payload unavailable' }),
                      mimeType: 'application/json',
                    },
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
                  {
                    uri: 'market://snapshot',
                    text: JSON.stringify(body, null, 2),
                    mimeType: 'application/json',
                  },
                ],
              }
            },
          },
        ],
      },
    })
  : undefined

// ─────────────────────────────────────────────────────────────
// Payload AI plugin (@ai-stack/payloadcms — ashbuilds/payload-ai)
// ─────────────────────────────────────────────────────────────
// Field-level AI actions (Compose / Proofread / Translate / Rephrase / image
// generation) for content collections. Provider keys are resolved from
// process.env at boot (OPENAI_API_KEY, ANTHROPIC_API_KEY,
// GOOGLE_GENERATIVE_AI_API_KEY, …) — syncAIEnv() keeps those in sync with the
// central Site Settings → AI config, so saving the key there makes the plugin
// active on the next boot. generatePromptOnInit seeds a default prompt per field
// once (dev only, per the plugin's README) so the AI actions work out of the box;
// production relies on admins configuring prompts per field via Settings.
//
// NOTE: the plugin manages its own per-field model settings. To keep the "one
// central model" rule (Site Settings → AI drives generation), the per-field
// Settings menu item — which contains the model picker — is disabled for all
// roles; generation uses the CENTRAL model (injected via generationModels).
const aiConfigured = Boolean(
  process.env.AI_API_KEY ||
  process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
  process.env.OPENAI_API_KEY ||
  process.env.ANTHROPIC_API_KEY ||
  process.env.MISTRAL_API_KEY ||
  process.env.OPENROUTER_API_KEY,
)

const aiPlugin = aiConfigured
  ? payloadAiPlugin({
      collections: {
        properties: true,
        projects: true,
        developers: true,
      },
      uploadCollectionSlug: 'media',
      generatePromptOnInit: process.env.NODE_ENV !== 'production',
      disableSponsorMessage: true,
      // generationModels injects the CENTRAL Site Settings → AI model (resolved live
      // per request) ahead of the plugin's default models, so all field-level text
      // generation follows the central provider/model instead of the plugin's
      // hardcoded defaults (see src/lib/ai/pluginModel.ts).
      generationModels: centralGenerationModels,
      access: {
        generate: ({ req }) => {
          const role = (req.user as { role?: string } | null)?.role
          return Boolean(req.user) && (role === 'super_admin' || role === 'admin')
        },
        settings: () => false,
      },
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

export default buildConfigWithRbacTweaks({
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
    NotificationTemplates,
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
    push: process.env.NODE_ENV !== 'production' && process.env.PAYLOAD_DB_PUSH === 'true',
  }),
  sharp,
  plugins: plugins as any,
})

// The RBAC plugin injects an `isSuperAdmin` checkbox at the top of the Users
// form. It is `readOnly` and auto-synced by the plugin from the user's Primary
// The RBAC plugin injects `isSuperAdmin` and `roles` fields at the top of the
// Users form. Both are read-only/auto-managed and the plugin is currently
// inactive (targetCollections: [], and Users.access overrides the plugin's
// checks), so the app's access is driven entirely by the `role` field. Exposing
// these as editable-looking controls is misleading — hide them from the editor
// UI. The values are still stored; `role` remains the single source of truth.
async function buildConfigWithRbacTweaks(config: Config): Promise<SanitizedConfig> {
  const sanitized = await buildConfig(config)
  const users = (sanitized.collections || []).find((c) => c.slug === (config.admin?.user || 'users'))
  if (users) {
    for (const f of users.fields) {
      if ('name' in f && (f.name === 'isSuperAdmin' || f.name === 'roles')) {
        f.admin = { ...(f.admin ?? {}), hidden: true }
      }
    }
  }

  // Ensure RBAC collections from the plugin appear cleanly under 'System & Settings'
  const rbacSlugs = ['roles', 'permissions', 'permission-features', 'permission-actions', 'roles-permissions']
  for (const c of sanitized.collections || []) {
    if (rbacSlugs.includes(c.slug)) {
      c.admin = { ...(c.admin ?? {}), group: 'System & Settings' }
    }
  }

  // Define collections/globals that are visible to agents based on their mandatory RBAC operations.
  // Everything else is hidden from agents and only visible to admin / super_admin.
  const agentVisibleSlugs = new Set([
    'properties',
    'projects',
    'developers',
    'media',
    'enquiries',
    'viewing-requests',
    'lead-activities',
    'follow-ups',
    'notifications',
    'locations',
    'amenities',
    'amenity-categories',
    'features',
    'feature-categories',
    'utilities',
    'document-types',
    'property-custom-fields',
  ])

  const hideForAgents = ({ user }: { user: any }) =>
    !user || (user.role !== 'admin' && user.role !== 'super_admin')

  // Apply visibility gating on collections
  for (const c of sanitized.collections || []) {
    if (!agentVisibleSlugs.has(c.slug)) {
      c.admin = {
        ...(c.admin ?? {}),
        hidden: hideForAgents,
      }
    }
  }

  // Apply visibility gating on globals
  for (const g of sanitized.globals || []) {
    if (!agentVisibleSlugs.has(g.slug)) {
      g.admin = {
        ...(g.admin ?? {}),
        hidden: hideForAgents,
      }
    }
  }

  return sanitized
}
