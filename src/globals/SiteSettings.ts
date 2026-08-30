import type { GlobalConfig, FieldAccess } from 'payload'
import { validateTheme } from '@/lib/themeValidation'
import { STORAGE_PROVIDER_OPTIONS } from '@/lib/storageProviders'
import { invalidateStorageConfig } from '@/lib/storageConfig'
import { invalidateCurrencyConfig } from '@/lib/format'
import { encryptSecret, decryptSecret } from '@/lib/ai/crypto'
import {
  isAIProvider,
  isKnownModel,
  FREE_MODELS,
  DEFAULT_MODELS,
  AIProvider,
  getMergedModelsForProvider,
  getAllModelsCatalog,
} from '@/lib/ai/models'
import { invalidateAICache, syncAIEnv } from '@/lib/ai/config'

// Field-level: only super_admin (and admin) may read the storage credentials.
const storageSecretRead: FieldAccess = ({ req: { user } }) =>
  !!user && (user.role === 'super_admin' || user.role === 'admin')

// AI configuration is super_admin-only to configure (docs rule #11).
const aiConfigWrite: FieldAccess = ({ req: { user } }) => user?.role === 'super_admin'
// The API key field is readable only by super_admin (never exposed to agents/clients).
const aiSecretRead: FieldAccess = ({ req: { user } }) => user?.role === 'super_admin'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Site Settings',
  admin: {
    group: 'System & Settings',
  },
  access: {
    read: () => true,
    update: ({ req: { user } }) => !!user && (user.role === 'super_admin' || user.role === 'admin'),
  },
  hooks: {
    // Enforce brand guardrails (hex, saturation <=80%, no AI-purple, radius scale).
    beforeChange: [
      ({ data }) => {
        validateTheme(data?.theme)
        return data
      },
      // Validate + encrypt the central AI API key (docs §21 / rule #7).
      ({ data, originalDoc }) => {
        const ai = data?.ai
        if (ai && typeof ai === 'object') {
          if (ai.enabled !== false && ai.provider && !isAIProvider(ai.provider)) {
            throw new Error(`Unsupported AI provider: ${ai.provider}`)
          }
          // When the provider changes, drop any model that isn't valid for it so
          // the saved config never carries a stale model from another provider.
          if (isAIProvider(ai.provider)) {
            const provider = ai.provider as AIProvider
            const prevProvider = (originalDoc as any)?.ai?.provider
            if (provider !== prevProvider) {
              const valid = FREE_MODELS[provider].some((m) => m.value === ai.model)
              if (!valid) ai.model = DEFAULT_MODELS[provider]
            }
          }
          // aiApiKey arrives from the masked field as:
          //  - '' (keep existing)  -> restore the previously stored value
          //  - '__CLEAR__'         -> remove the key
          //  - a plaintext string  -> encrypt and store
          if (typeof ai.aiApiKey === 'string') {
            if (ai.aiApiKey === '__CLEAR__') {
              ai.aiApiKey = ''
            } else if (ai.aiApiKey.length > 0) {
              ai.aiApiKey = encryptSecret(ai.aiApiKey)
            } else {
              // Keep existing: copy the stored (encrypted) value back so it is
              // not overwritten with an empty string.
              const prev = (originalDoc as any)?.ai?.aiApiKey
              if (typeof prev === 'string') ai.aiApiKey = prev
            }
          }
        }
        return data
      },
    ],
    afterChange: [
      // Keep the central AI resolver cache + env bridge in sync (docs §19 / §11).
      ({ req }) => {
        invalidateAICache()
        syncAIEnv(req?.payload)
        return
      },
      // Invalidate the cached storage config so provider switches take effect
      // immediately (the adapter reads it per-request, but the cache has a TTL).
      () => {
        invalidateStorageConfig()
        return undefined
      },
      // Invalidate the cached currency config so CMS currency changes (code,
      // symbol, decimals, separators) take effect without a server restart.
      () => {
        invalidateCurrencyConfig()
        try {
          // Dynamic import / safe revalidation for Next.js Data Cache
          import('next/cache').then(({ revalidateTag }) => {
            revalidateTag('site-settings')
            revalidateTag('search-filter-data')
          }).catch(() => {})
        } catch {}
        return undefined
      },
    ],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Brand & Contact',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'companyName', type: 'text', defaultValue: 'Real Estate', required: true, admin: { width: '50%' } },
                { name: 'defaultLanguage', type: 'select',
                  options: [
                    { label: 'English', value: 'en' },
                    { label: 'Arabic', value: 'ar' },
                  ],
                  defaultValue: 'en',
                  admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'logo', type: 'upload', relationTo: 'media', admin: { width: '50%' } },
                { name: 'favicon', type: 'upload', relationTo: 'media', admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'phone', type: 'text', admin: { width: '50%' } },
                { name: 'whatsapp', type: 'text', admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'email', type: 'email', admin: { width: '50%' } },
                { name: 'address', type: 'text', admin: { width: '50%' } },
              ],
            },
            { name: 'socialLinks', type: 'array',
              fields: [
                { name: 'platform', type: 'text' },
                { name: 'url', type: 'text' },
              ] },
          ],
        },
        {
          label: 'Maintenance',
          fields: [
            { name: 'maintenanceMode', type: 'checkbox', defaultValue: false, label: 'Maintenance Mode',
              admin: {
                description: 'When enabled, the public site shows a maintenance page and non-admin access is blocked.',
              } },
            { name: 'maintenanceMessage', type: 'textarea',
              admin: {
                condition: (data) => data?.maintenanceMode === true,
              } },
          ],
        },
        {
          label: 'Map',
          fields: [
            {
              name: 'maps',
              type: 'group',
              label: 'Map Integration',
              admin: {
                description:
                  'Select the map engine used on the public site and the admin location picker defaults. OpenStreetMap works without any key; Google / MapLibre require their credentials.',
              },
              fields: [
                {
                  name: 'provider',
                  type: 'select',
                  defaultValue: 'osm',
                  required: true,
                  label: 'Public Map Provider',
                  options: [
                    { label: 'OpenStreetMap (Leaflet)', value: 'osm' },
                    { label: 'Google Maps', value: 'google' },
                    { label: 'MapLibre GL', value: 'maplibre' },
                  ],
                },
                {
                  name: 'googleMapsApiKey',
                  type: 'text',
                  label: 'Google Maps API Key',
                  admin: {
                    condition: (data: any) => data?.maps?.provider === 'google',
                    description: 'Required for the Google Maps public provider.',
                  },
                },
                {
                  name: 'maplibreStyleUrl',
                  type: 'text',
                  label: 'MapLibre Style URL',
                  admin: {
                    condition: (data: any) => data?.maps?.provider === 'maplibre',
                    description: 'A MapLibre style JSON URL (e.g. a free demo style). Falls back to OSM raster if empty.',
                  },
                },
                {
                  name: 'defaultCenterLat',
                  type: 'number',
                  label: 'Default Center Latitude',
                  defaultValue: 23.588,
                  min: -90,
                  max: 90,
                },
                {
                  name: 'defaultCenterLng',
                  type: 'number',
                  label: 'Default Center Longitude',
                  defaultValue: 58.405,
                  min: -180,
                  max: 180,
                },
                {
                  name: 'defaultZoom',
                  type: 'number',
                  label: 'Default Zoom',
                  defaultValue: 12,
                  min: 0,
                  max: 22,
                },
              ],
            },
          ],
        },
        {
          label: 'Currency',
          fields: [
            {
              name: 'currency',
              type: 'group',
              label: 'Currency Settings',
              admin: {
                description:
                  'Global platform currency. Property prices are stored as numeric values and rendered using this configuration (spec §17). Changing this affects all displayed prices.',
              },
              fields: [
                { name: 'defaultCurrencyCode', type: 'text', defaultValue: 'OMR', required: true },
                { name: 'defaultCurrencyName', type: 'text', defaultValue: 'Omani Rial' },
                { name: 'defaultCurrencySymbol', type: 'text', defaultValue: 'ر.ع.' },
                {
                  name: 'currencyPosition',
                  type: 'select',
                  options: [
                    { label: 'Before', value: 'before' },
                    { label: 'After', value: 'after' },
                  ],
                  defaultValue: 'before',
                },
                { name: 'currencyDecimalPlaces', type: 'number', defaultValue: 3, min: 0, max: 6 },
                { name: 'currencyThousandSeparator', type: 'text', defaultValue: ',' },
                { name: 'currencyDecimalSeparator', type: 'text', defaultValue: '.' },
              ],
            },
          ],
        },
        {
          label: 'Storage',
          fields: [
            {
              name: 'storage',
              type: 'group',
              label: 'Media Storage',
              admin: {
                description:
                  'Choose where uploaded media is stored. Leave the provider empty to keep using local disk (the default). When a provider is selected, media uploads go to that S3-compatible bucket.',
              },
              fields: [
                {
                  name: 'provider',
                  type: 'select',
                  defaultValue: '',
                  label: 'Storage Provider',
                  options: STORAGE_PROVIDER_OPTIONS,
                  admin: {
                    description:
                      'Select an S3-compatible provider. "Local disk (default)" keeps media on the server as today.',
                  },
                },
                {
                  name: 'bucket',
                  type: 'text',
                  label: 'Bucket Name',
                  required: true,
                  admin: {
                    width: '50%',
                    condition: (data: any) => !!data?.storage?.provider,
                  },
                },
                {
                  name: 'region',
                  type: 'text',
                  label: 'Region',
                  defaultValue: 'us-east-1',
                  admin: {
                    width: '50%',
                    condition: (data: any) => !!data?.storage?.provider,
                  },
                },
                {
                  name: 'endpoint',
                  type: 'text',
                  label: 'Endpoint (optional)',
                  admin: {
                    width: '100%',
                    condition: (data: any) =>
                      ['minio', 'custom', 'cloudflare-r2', 'digitalocean', 'wasabi', 'backblaze-b2', 'linode'].includes(
                        data?.storage?.provider,
                      ),
                    description:
                      'Auto-derived from the provider + region when blank (e.g. https://<region>.digitaloceanspaces.com). Override for MinIO or a custom endpoint.',
                  },
                },
                {
                  name: 'accessKeyId',
                  type: 'text',
                  label: 'Access Key ID',
                  access: { read: storageSecretRead },
                  admin: {
                    width: '50%',
                    condition: (data: any) => !!data?.storage?.provider,
                  },
                },
                {
                  name: 'secretAccessKey',
                  type: 'text',
                  label: 'Secret Access Key',
                  access: { read: storageSecretRead },
                  admin: {
                    width: '50%',
                    condition: (data: any) => !!data?.storage?.provider,
                    description: 'Stored in the database. Restricted to super_admin. Encrypt before production use.',
                  },
                },
                {
                  name: 'forcePathStyle',
                  type: 'checkbox',
                  label: 'Force Path-Style URLs',
                  defaultValue: true,
                  admin: {
                    condition: (data: any) => !!data?.storage?.provider,
                    description:
                      'Required for most S3-compatible providers (R2, DO, Wasabi, etc). Leave on except for AWS S3.',
                  },
                },
                {
                  name: 'publicBaseUrl',
                  type: 'text',
                  label: 'Public Base URL (optional)',
                  admin: {
                    width: '100%',
                    condition: (data: any) => !!data?.storage?.provider,
                    description:
                      'Optional CDN/CNAME in front of the bucket. Used to build public file URLs. Leave blank to use the endpoint.',
                  },
                },
                {
                  name: 'acl',
                  type: 'select',
                  label: 'Access Control',
                  defaultValue: 'public-read',
                  options: [
                    { label: 'Public read', value: 'public-read' },
                    { label: 'Private (signed URLs)', value: 'private' },
                  ],
                  admin: {
                    condition: (data: any) => !!data?.storage?.provider,
                    description: 'Private files are served via short-lived signed URLs.',
                  },
                },
              ],
            },
          ],
        },
        {
          label: 'Theme',
          fields: [
            {
              name: 'theme',
              type: 'group',
              label: 'Frontend Theme',
              admin: {
                description:
                  'All public-site colors, radii, and fonts are driven from here. Changes apply without a code deploy. Brand rules (single muted green accent, no AI-purple, 8/12/16px radii) are enforced on save.',
              },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'primary', type: 'text', defaultValue: '#146356', required: true, label: 'Brand color (main)', admin: { width: '50%', description: 'The main color used for buttons, links and key highlights across the site.', components: { Field: { path: '@/components/admin/ColorPicker#default' } } } },
                    { name: 'primaryDark', type: 'text', defaultValue: '#0f4d42', label: 'Brand color (darker — hover & pressed)', admin: { width: '50%', description: 'A darker shade of the brand color, used when buttons are hovered or pressed.', components: { Field: { path: '@/components/admin/ColorPicker#default' } } } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'primaryLight', type: 'text', defaultValue: '#1f8473', label: 'Brand color (lighter — focus ring)', admin: { width: '50%', description: 'A lighter shade of the brand color, used for input focus outlines.', components: { Field: { path: '@/components/admin/ColorPicker#default' } } } },
                    { name: 'primaryContent', type: 'text', defaultValue: '#ffffff', label: 'Text color on brand buttons', admin: { width: '50%', description: 'The color of text and icons placed on top of the brand color.', components: { Field: { path: '@/components/admin/ColorPicker#default' } } } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'base100', type: 'text', defaultValue: '#ffffff', label: 'Page background', admin: { width: '50%', description: 'The main background color of the site (e.g. white).', components: { Field: { path: '@/components/admin/ColorPicker#default' } } } },
                    { name: 'base200', type: 'text', defaultValue: '#f5f7f7', label: 'Card & panel background', admin: { width: '50%', description: 'A slightly tinted background used for cards, panels and soft sections.', components: { Field: { path: '@/components/admin/ColorPicker#default' } } } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'base300', type: 'text', defaultValue: '#e7ecec', label: 'Borders & dividers', admin: { width: '50%', description: 'The color of lines, borders and dividers between elements.', components: { Field: { path: '@/components/admin/ColorPicker#default' } } } },
                    { name: 'baseContent', type: 'text', defaultValue: '#1b2227', label: 'Body text color', admin: { width: '50%', description: 'The default color of reading text on the page.', components: { Field: { path: '@/components/admin/ColorPicker#default' } } } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'success', type: 'text', defaultValue: '#12815a', label: 'Success messages', admin: { width: '50%', description: 'Color for confirmation and success notices (e.g. "Saved").', components: { Field: { path: '@/components/admin/ColorPicker#default' } } } },
                    { name: 'warning', type: 'text', defaultValue: '#b45309', label: 'Warning messages', admin: { width: '50%', description: 'Color for caution and warning notices.', components: { Field: { path: '@/components/admin/ColorPicker#default' } } } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'error', type: 'text', defaultValue: '#b42318', label: 'Error messages', admin: { width: '50%', description: 'Color for errors and invalid input.', components: { Field: { path: '@/components/admin/ColorPicker#default' } } } },
                    { name: 'info', type: 'text', defaultValue: '#1f6feb', label: 'Info messages', admin: { width: '50%', description: 'Color for neutral information and links.', components: { Field: { path: '@/components/admin/ColorPicker#default' } } } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'radiusField', type: 'text', defaultValue: '0.5rem', label: 'Corner roundness — inputs & buttons', admin: { width: '50%', description: 'How rounded small elements (buttons, fields) are. 0.5rem ≈ 8px.' } },
                    { name: 'radiusCard', type: 'text', defaultValue: '0.75rem', label: 'Corner roundness — cards & panels', admin: { width: '50%', description: 'How rounded larger elements (cards, images) are. 0.75rem ≈ 12px.' } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'radiusSelector', type: 'text', defaultValue: '0.5rem', label: 'Corner roundness — selectors', admin: { width: '33%' } },
                    { name: 'sizeSelector', type: 'text', defaultValue: '0.45rem', label: 'Size — selectors', admin: { width: '33%' } },
                    { name: 'sizeField', type: 'text', defaultValue: '0.45rem', label: 'Size — fields', admin: { width: '33%' } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'borderWidth', type: 'text', defaultValue: '1px', label: 'Border width', admin: { width: '33%' } },
                    { name: 'depth', type: 'select', defaultValue: '1', label: 'Depth (shadow intensity)', options: [{label: 'None', value: '0'}, {label: 'Standard', value: '1'}], admin: { width: '33%' } },
                    { name: 'noise', type: 'select', defaultValue: '0', label: 'Noise (grain intensity)', options: [{label: 'None', value: '0'}, {label: 'Subtle', value: '1'}], admin: { width: '33%' } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'fontDisplay', type: 'text', defaultValue: "'Google Sans', ui-sans-serif, system-ui, sans-serif", label: 'Headings font', admin: { width: '50%', description: 'Font used for page titles and headings.' } },
                    { name: 'fontBody', type: 'text', defaultValue: "'Noto Sans', ui-sans-serif, system-ui, sans-serif", label: 'Body text font', admin: { width: '50%', description: 'Font used for paragraphs and general text.' } },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'AI',
          fields: [
            {
              type: 'group',
              name: 'ai',
              label: 'Central AI Configuration',
              admin: {
                description:
                  'One provider + model powers EVERY AI feature on the portal (property content generation, translation, the listing assistant, and the customer chatbot). There are no per-page model settings. Provider and model are selected here only; if no API key is stored, the AI_API_KEY from the .env file is used as backup.',
                components: {
                  afterInput: [{ path: '@/components/admin/AIStatusPanel#default' }],
                },
              },
              fields: [
                {
                  name: 'enabled',
                  type: 'checkbox',
                  defaultValue: true,
                  label: 'AI Enabled',
                  access: { read: aiSecretRead, update: aiConfigWrite },
                },
                {
                  name: 'provider',
                  type: 'select',
                  defaultValue: 'google',
                  required: true,
                  label: 'AI Provider',
                  options: [
                    { label: 'Google (Gemini)', value: 'google' },
                    { label: 'OpenAI', value: 'openai' },
                    { label: 'Anthropic (Claude)', value: 'anthropic' },
                    { label: 'Mistral', value: 'mistral' },
                    { label: 'OpenRouter', value: 'openrouter' },
                  ],
                  admin: {
                    description: 'Which AI service powers all AI features (content generation, translation, assistant, chatbot).',
                  },
                  access: { read: aiSecretRead, update: aiConfigWrite },
                },
                {
                  name: 'model',
                  type: 'select',
                  label: 'AI Model',
                  required: false,
                  // Full per-provider catalog; filterOptions narrows it to the
                  // selected provider so the dropdown only shows valid models.
                  options: [
                    { label: '(automatic free default)', value: '' },
                    ...Object.entries(getAllModelsCatalog()).flatMap(([provider, models]) =>
                      models.map((m) => ({
                        label: `${m.label}${m.free ? ' · free' : ''}`,
                        value: m.value,
                      })),
                    ),
                  ],
                  filterOptions: ({ siblingData, data }) => {
                    const provider = ((siblingData as any)?.provider || (siblingData as any)?.ai?.provider || (data as any)?.ai?.provider) as AIProvider | undefined
                    if (!provider) {
                      return [{ label: '(automatic free default)', value: '' }]
                    }
                    const merged = getMergedModelsForProvider(provider)
                    return [
                      { label: '(automatic free default)', value: '' },
                      ...merged.map((m) => ({
                        label: `${m.label}${m.free ? ' · free' : ''}`,
                        value: m.value,
                      })),
                    ]
                  },
                  validate: (val: unknown) => {
                    if (val === undefined || val === null || val === '') return true
                    if (typeof val === 'string' && val.trim().length > 0) return true
                    return 'Invalid model string.'
                  },
                  admin: {
                    condition: (data: any) => !!data?.ai?.provider,
                    description:
                      'Select a multimodal model or leave as "(automatic free default)" to use the provider default. Custom models can be added to src/config/ai-models.json or fetched via /api/ai/models?refresh=true.',
                    width: '50%',
                  },
                  access: { read: aiSecretRead, update: aiConfigWrite },
                },
                {
                  name: 'aiApiKey',
                  type: 'text',
                  label: 'Provider API Key',
                  required: false,
                  access: { read: aiSecretRead, update: aiConfigWrite },
                  admin: {
                    condition: (data: any) => !!data?.ai?.provider,
                    components: {
                      Field: { path: '@/components/admin/AISecretField#default' },
                    },
                    description:
                      'The secret API key for the provider above. Stored encrypted at rest. If left empty, the .env file key (AI_API_KEY or <PROVIDER>_API_KEY) is used as backup. Never exposed to the browser, agents, or public APIs.',
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  ],
}
