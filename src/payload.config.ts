import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import type { Config, SanitizedConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import { seoPlugin } from '@payloadcms/plugin-seo'
import { multiProviderS3Plugin } from '@/storage/multiProviderS3Plugin'
import { mcpPlugin } from '@payloadcms/plugin-mcp'
import { payloadAiPlugin } from '@ai-stack/payloadcms'
import { centralGenerationModels } from '@/lib/ai/pluginModel'
import { resolvePoolMax } from '@/lib/dbPool'
import type { DefaultTranslationsObject, Language } from '@payloadcms/translations'
import { translations as payloadTranslations } from '@payloadcms/translations/all'
import { enCollections, arCollections } from '@/i18n'

const payloadEn = (payloadTranslations as Record<string, Language<DefaultTranslationsObject>>).en!
const payloadAr = (payloadTranslations as Record<string, Language<DefaultTranslationsObject>>).ar!
import nodemailer from 'nodemailer'

import { Users } from './collections/Users'
import { AiUsage } from './collections/AiUsage'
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
import { Agents } from './collections/Agents'
import { Developers } from './collections/Developers'
import { Projects } from './collections/Projects'
import { Properties } from './collections/Properties'
import { Reviews } from './collections/Reviews'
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
import { ConsentLogs } from './collections/ConsentLogs'
import { BreachLogs } from './collections/BreachLogs'
import { DataSubjectRequests } from './collections/DataSubjectRequests'
import { NotificationTemplates } from './collections/NotificationTemplates'
import { SiteSettings } from './globals/SiteSettings'
import { SeoSettings } from './globals/SeoSettings'
import { getServerUrl } from './lib/serverUrl'
import { validateFatalEnv } from './lib/env'
import { validateImageOnly } from './lib/uploadConstraints'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

// Fail fast on missing/weak fatal env vars (throws in production, warns in dev).
// Runs at module load so `next build` and `payload` CLI are covered too.
validateFatalEnv()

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
        // Payload's own emails (password reset, verification) ride this
        // transport; an unreachable SMTP server must fail fast rather than
        // hold the request for minutes on the default socket timeout.
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 30_000,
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
// AI_PLUGIN_ENABLED=true is required to activate the @ai-stack/payloadcms field-level
// AI plugin. This is kept separate from AI_API_KEY (which drives the AI assistant and
// central model) because @ai-stack/payloadcms 3.68.0 is NOT yet compatible with
// payload 3.88.0 and causes blank admin form fields when active.
// Only set AI_PLUGIN_ENABLED=true once @ai-stack/payloadcms releases a version that
// supports payload >=3.88.0.
const aiConfigured = Boolean(
  process.env.AI_PLUGIN_ENABLED === 'true' &&
  (
    process.env.AI_API_KEY ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
    process.env.OPENAI_API_KEY ||
    process.env.ANTHROPIC_API_KEY ||
    process.env.MISTRAL_API_KEY ||
    process.env.OPENROUTER_API_KEY
  ),
)

const aiPlugin = aiConfigured
  ? payloadAiPlugin({
      collections: {
        properties: true,
        projects: true,
        developers: true,
      },
      uploadCollectionSlug: 'media',
      generatePromptOnInit: false,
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
    collections: ['properties', 'projects', 'developers', 'locations'],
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
  ...(storagePlugin ? [storagePlugin] : []),
  ...(mcpPluginInstance ? [mcpPluginInstance] : []),
  ...(aiPlugin ? [aiPlugin] : []),
]

// S3 / MCP / AI plugins above are env-gated; when their env vars are unset the
// project keeps its current local-only behavior (local disk media, no MCP, no AI).

export default buildConfigWithRbacTweaks({
  // Disable anonymous telemetry. The payload telemetry endpoint is unreachable
  // from this environment and the fetch has no timeout, which blocks every
  // getPayload() call (~55s per request) and makes the whole site hang.
  telemetry: false,
  serverURL: getServerUrl(),
  email: emailAdapter,
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    components: {
      providers: ['@/components/payload/LocaleLanguageSynchronizer#LocaleLanguageSynchronizer'],
      afterNavLinks: [
        '@/components/payload/AdminInsightsLink#AdminInsightsLink',
        '@/components/payload/AdminLogoutLink#AdminLogoutLink',
      ],
      views: {
        // Custom root view rendered at /admin/insights (server component).
        insights: {
          Component: '@/components/admin/InsightsView#InsightsView',
          path: '/insights',
          exact: true,
        },
      },
    },
  },
  i18n: {
    fallbackLanguage: 'en',
    supportedLanguages: {
      en: {
        dateFNSKey: payloadEn.dateFNSKey,
        translations: { ...payloadEn.translations, ...enCollections },
      },
      ar: {
        dateFNSKey: payloadAr.dateFNSKey,
        translations: { ...payloadAr.translations, ...arCollections },
      },
    },
  },
  localization: {
    locales: [
      { label: 'English', code: 'en' },
      { label: 'Arabic', code: 'ar', rtl: true },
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
    Agents,
    Developers,
    Projects,
    Properties,
    Reviews,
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
    NotificationTemplates,
    // Oman PDPL / Royal Decree 79/2025 compliance register
    ConsentLogs,
    BreachLogs,
    DataSubjectRequests,
    AiUsage,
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
      // The managed instance caps `max_connections` at 20, of which 4 are not ours
      // (3 superuser-reserved + Aiven's own management client), so the app's whole
      // budget across every replica is **16**. See src/lib/dbPool.ts for the measured
      // arithmetic and `scripts/verify-db-pool-budget.ts` for the live gate.
      max: resolvePoolMax(),
      // Reap idle clients aggressively. The instance is tiny, and evidence showed
      // connections sitting `idle` for 7+ HOURS: `max` is a ceiling, not a floor, so a
      // process that once peaked never gives the slots back and the *next* process to
      // start is refused (`53300`) — a self-inflicted outage with no leak in the code.
      idleTimeoutMillis: 10_000,
      // A connect that cannot get a slot must fail loudly and fast rather than
      // holding a request open.
      connectionTimeoutMillis: 10_000,
    },
    push: process.env.NODE_ENV !== 'production' && process.env.PAYLOAD_DB_PUSH === 'true',
  }),
  sharp,
  plugins: plugins as any,
})

// ─────────────────────────────────────────────────────────────
// Image-only upload fields: early client-side guard
// ─────────────────────────────────────────────────────────────
// `filterOptions` on an upload field only narrows the "choose from existing"
// drawer. Payload derives the file picker's `accept` attribute from the
// COLLECTION's `upload.mimeTypes` — and `media` deliberately allows
// `application/pdf` (floor plans, brochures, legal documents). So a PDF picked
// in an image-only field (logo, favicon, avatar…) is uploaded to Media and only
// rejected later, on save, by `validateImageOnly` — leaving a stray PDF in the
// library and surfacing the error far too late.
//
// Attach the client guard to every field that uses `validateImageOnly` so the
// picker and dropzones refuse non-images up front. `validateImageOnly` stays in
// place as the enforcement layer for direct API writes.
//
// Applied here, after sanitize, so all current and future image-only fields are
// covered by one rule instead of a component path repeated at 16 call sites.
const IMAGE_ONLY_UPLOAD_FIELD =
  '@/components/admin/ImageOnlyUploadField#ImageOnlyUploadField'

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- sanitized field configs are deeply generic
const applyImageOnlyUploadGuards = (fields: any[] | undefined): number => {
  let patched = 0
  for (const field of fields ?? []) {
    if (field?.type === 'upload' && field.validate === validateImageOnly) {
      field.admin = {
        ...(field.admin ?? {}),
        components: {
          ...(field.admin?.components ?? {}),
          Field: IMAGE_ONLY_UPLOAD_FIELD,
        },
      }
      patched += 1
    }
    // Recurse into every container shape that can hold sub-fields.
    if (Array.isArray(field?.fields)) {
      patched += applyImageOnlyUploadGuards(field.fields)
    }
    if (field?.type === 'tabs' && Array.isArray(field.tabs)) {
      for (const tab of field.tabs) patched += applyImageOnlyUploadGuards(tab?.fields)
    }
    if (field?.type === 'blocks' && Array.isArray(field.blocks)) {
      for (const block of field.blocks) {
        if (block && typeof block === 'object' && Array.isArray(block.fields)) {
          patched += applyImageOnlyUploadGuards(block.fields)
        }
      }
    }
  }
  return patched
}

// ─────────────────────────────────────────────────────────────
// Admin label coverage: fill in the labels Payload had to invent
// ─────────────────────────────────────────────────────────────
// A field with no `label` is not an error: Payload's config sanitisation
// auto-labels it from the field name (`startingPrice` → "Starting Price").
// That label is a **plain `string`**, so the admin panel renders the same
// English text in every locale and nothing looks broken. Before this pass, 72
// project-authored label slots were English-only — `projects` alone had 46
// fields with no label at all, including `name`.
//
// The signal is therefore NOT `label === undefined` (never true for an ordinary
// field) but **a label that is a plain string rather than an `{en, ar}` object**.
// `scripts/verify-collection-labels.ts` is the gate that reports it.
//
// Wiring 72 labels at their call sites would fix today's gap and drift again
// tomorrow, so the catalogue is applied here — once, after sanitize — mirroring
// how `applyImageOnlyUploadGuards()` handles image-only fields. Keys are read
// straight out of the flat `collections.*.json` catalogues, so adding an entry
// there is enough to localize a field. `scripts/add-admin-labels.ts` adds them.
const catalogueEn = enCollections as Record<string, string>
const catalogueAr = arCollections as Record<string, string>

type LocalizedLabel = { en: string; ar: string }

/** Already an `{en, ar}` object (or a component) — leave it alone. */
const isLocalizedLabel = (label: unknown): boolean =>
  typeof label === 'object' && label !== null && ('en' in label || 'ar' in label)

/** A plain string: Payload's auto-label, or a hardcoded one. Both are English-only. */
const isAutoLabel = (label: unknown): boolean =>
  typeof label === 'string' && label.trim().length > 0

const catalogueLookup = (key: string): LocalizedLabel | undefined => {
  const en = catalogueEn[key]
  if (typeof en !== 'string' || !en.trim()) return undefined
  const ar = catalogueAr[key]
  // Never ship a half-translated label — fall back to English rather than blank.
  return { en, ar: typeof ar === 'string' && ar.trim() ? ar : en }
}

/** `pageSeo` → `page-seo`, so the kebab-cased `site-settings` keys also resolve. */
const toKebab = (segment: string): string =>
  segment.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()

/**
 * The catalogue is not internally consistent about field paths, so try the
 * conventions actually present: full path, kebab-cased path, then bare leaf
 * name (the oldest keys, e.g. `projects.fields.assignedAgent`).
 */
const catalogueCandidates = (path: string): string[] => {
  const leaf = path.split('.').pop() ?? path
  return [...new Set([path, path.split('.').map(toKebab).join('.'), leaf])]
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- sanitized field configs are deeply generic
const applyCatalogLabels = (fields: any[] | undefined, slug: string): number => {
  let patched = 0

  const labelFor = (path: string): LocalizedLabel | undefined => {
    for (const p of catalogueCandidates(path)) {
      const hit = catalogueLookup(`collections.${slug}.fields.${p}`)
      if (hit) return hit
    }
    return undefined
  }

  const descriptionFor = (path: string): LocalizedLabel | undefined => {
    for (const p of catalogueCandidates(path)) {
      const hit = catalogueLookup(`collections.${slug}.descriptions.${p}`)
      if (hit) return hit
    }
    return undefined
  }

  const optionFor = (path: string, value: string, index: number): LocalizedLabel | undefined => {
    for (const p of catalogueCandidates(path)) {
      // Value-based keys are canonical; the index form is the older convention
      // still used by `site-settings` (e.g. `options.maps.provider.0`).
      const hit =
        catalogueLookup(`collections.${slug}.options.${p}.${value}`) ??
        catalogueLookup(`collections.${slug}.options.${p}.${index}`)
      if (hit) return hit
    }
    return undefined
  }

  const walk = (list: any[] | undefined, prefix: string[]): void => {
    for (const field of list ?? []) {
      if (!field || typeof field !== 'object') continue
      const name: string | undefined = typeof field.name === 'string' ? field.name : undefined
      const path = [...prefix, name].filter(Boolean).join('.')
      const childPrefix = name ? [...prefix, name] : prefix

      if (name && isAutoLabel(field.label)) {
        const hit = labelFor(path)
        if (hit) {
          field.label = hit
          patched += 1
        }
      }

      if (name && isAutoLabel(field.admin?.description)) {
        const hit = descriptionFor(path)
        if (hit) {
          field.admin = { ...(field.admin ?? {}), description: hit }
          patched += 1
        }
      }

      if (name && Array.isArray(field.options)) {
        field.options.forEach((option: any, index: number) => {
          if (!option || typeof option !== 'object' || !isAutoLabel(option.label)) return
          const value = typeof option.value === 'string' ? option.value : String(option.value ?? '')
          const hit = optionFor(path, value, index)
          if (hit) {
            option.label = hit
            patched += 1
          }
        })
      }

      // Recurse into every container shape that can hold sub-fields. Tabs are
      // transparent (they do not contribute to the field path) and are named by
      // hand, so their label is looked up by `tab.name` when one exists.
      if (field.type === 'tabs' && Array.isArray(field.tabs)) {
        for (const tab of field.tabs) {
          if (!tab || typeof tab !== 'object') continue
          if (typeof tab.name === 'string' && isAutoLabel(tab.label)) {
            const hit = catalogueLookup(`collections.${slug}.tabs.${tab.name}`)
            if (hit) {
              tab.label = hit
              patched += 1
            }
          }
          walk(tab.fields, prefix)
        }
      } else if (field.type === 'blocks' && Array.isArray(field.blocks)) {
        for (const block of field.blocks) {
          if (block && typeof block === 'object') walk(block.fields, childPrefix)
        }
      } else if (Array.isArray(field.fields)) {
        walk(field.fields, childPrefix)
      }
    }
  }

  walk(fields, [])
  return patched
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- sanitized collection/global configs are deeply generic
const applyCatalogScopeLabels = (scope: any, slug: string, isGlobal: boolean): number => {
  let patched = 0
  const set = (holder: any, prop: string, key: string) => {
    if (!holder || isLocalizedLabel(holder[prop])) return
    if (!isAutoLabel(holder[prop])) return
    const hit = catalogueLookup(key)
    if (hit) {
      holder[prop] = hit
      patched += 1
    }
  }
  if (isGlobal) {
    set(scope, 'label', `collections.${slug}.label`)
  } else {
    set(scope.labels, 'singular', `collections.${slug}.labels.singular`)
    set(scope.labels, 'plural', `collections.${slug}.labels.plural`)
  }
  if (scope.admin) set(scope.admin, 'group', `collections.${slug}.group`)
  return patched
}

// Apply admin-panel visibility gating so agents only see the collections and
// globals their role is allowed to work with; everything else is visible to
// admin / super_admin only. Access control itself is enforced in code via
// src/access (the `role` field is the single source of truth).
async function buildConfigWithRbacTweaks(config: Config): Promise<SanitizedConfig> {
  const sanitized = await buildConfig(config)

  // Define collections/globals that are visible to agents based on their mandatory operations.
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
    'reviews',
  ])

  const hideForAgents = ({ user }: { user: any }) =>
    !user || (user.role !== 'admin' && user.role !== 'super_admin')

  // Apply visibility gating on collections
  for (const c of sanitized.collections || []) {
    // Never touch Payload's internal collections; they default to hidden and
    // should stay hidden from everyone (incl. admin / super_admin).
    if (c.slug.startsWith('payload-')) continue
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

  // Attach the client-side guard to every image-only upload field. This keys
  // off the `validateImageOnly` reference, so if that validator is ever renamed
  // or wrapped the guard would silently stop applying — fail loudly instead.
  let guardedFields = 0
  for (const c of sanitized.collections || []) {
    guardedFields += applyImageOnlyUploadGuards(c.fields)
  }
  for (const g of sanitized.globals || []) {
    guardedFields += applyImageOnlyUploadGuards(g.fields)
  }
  if (guardedFields === 0) {
    throw new Error(
      '[payload.config] No image-only upload field matched for the client upload guard. ' +
        'applyImageOnlyUploadGuards() keys off `validate: validateImageOnly` — if that ' +
        'validator was renamed, wrapped or replaced, update the match or image-only fields ' +
        'will accept PDFs until the user hits Save.',
    )
  }

  // Fill in the admin labels the catalogue already knows about. Payload
  // auto-labels any field without one, which renders English in every locale —
  // this pass is what makes the collections' admin UI actually bilingual.
  let localizedLabels = 0
  for (const c of sanitized.collections || []) {
    localizedLabels += applyCatalogScopeLabels(c, c.slug, false)
    localizedLabels += applyCatalogLabels(c.fields, c.slug)
  }
  for (const g of sanitized.globals || []) {
    localizedLabels += applyCatalogScopeLabels(g, g.slug, true)
    localizedLabels += applyCatalogLabels(g.fields, g.slug)
  }
  if (localizedLabels === 0) {
    throw new Error(
      '[payload.config] No admin label matched for the catalogue backfill. ' +
        'applyCatalogLabels() reads `collections.<slug>.fields|descriptions|options.…` out of ' +
        'src/i18n/collections.{en,ar}.json — if that key convention changed, update the lookup ' +
        'or every unlabelled field silently renders English in both locales.',
    )
  }

  return sanitized
}
