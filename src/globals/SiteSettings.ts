import type { GlobalConfig, FieldAccess } from 'payload'
import { ValidationError } from 'payload'
import { validateThemeField } from '@/lib/themeValidation'
import { STORAGE_PROVIDER_OPTIONS } from '@/lib/storageProviders'
import { invalidateStorageConfig } from '@/lib/storageConfig'
import { invalidateCurrencyConfig } from '@/lib/format'
import { AI_KEY_MASK, encryptSecret, isEncryptedSecret } from '@/lib/ai/crypto'
import { isAIProvider } from '@/lib/ai/models'
import { invalidateAICache, syncAIEnv } from '@/lib/ai/config'
import { collections as labels } from '@/i18n'
import { SOCIAL_ICON_KEYS } from '@/lib/icons/registry'
import { currencies } from '@/data/currencies'
import { imageOnlyFilterOptions, validateImageOnly } from '@/lib/uploadConstraints'

// `currencies` is a per-country list, so the same code / name / symbol recurs
// many times (e.g. `EUR` and "Euro" for ~40 countries). Postgres ENUMs reject
// duplicate labels, which made every schema push fail. De-duplicate each option
// list by the value that actually gets stored.
const dedupe = <T,>(arr: T[], key: (t: T) => string): T[] =>
  Array.from(new Map(arr.map((x) => [key(x), x])).values())

// Field-level: only super_admin (and admin) may read the storage credentials.
const storageSecretRead: FieldAccess = ({ req: { user } }) =>
  !!user && (user.role === 'super_admin' || user.role === 'admin')

// AI configuration is super_admin-only to configure (docs rule #11).
const aiConfigWrite: FieldAccess = ({ req: { user } }) => user?.role === 'super_admin'
// The API key field is readable only by super_admin (never exposed to agents/clients).
const aiSecretRead: FieldAccess = ({ req: { user } }) => user?.role === 'super_admin'

// The placeholder rendered in the admin instead of the stored AES-256-GCM
// ciphertext (`AI_KEY_MASK` in `@/lib/ai/crypto`). Authenticated (browser) reads
// get the mask; server-side reads made through the Local API have no user and
// still receive the real value.

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: labels['site-settings'].labels.singular,
  admin: {
    group: labels['site-settings'].group,
  },
  access: {
    read: () => true,
    update: ({ req: { user } }) => !!user && (user.role === 'super_admin' || user.role === 'admin'),
  },
  hooks: {
    // Enforce brand guardrails (hex, saturation <=80%, no AI-purple).
    // Throws Payload ValidationError (400) with per-field paths so the admin
    // shows inline errors instead of a generic 500.
    beforeChange: [
      ({ data, req }) => {
        const theme = data?.theme
        if (theme && typeof theme === 'object') {
          const errors: Array<{ path: string; message: string }> = []
          for (const [key, value] of Object.entries(theme)) {
            const message = validateThemeField(key, value)
            if (message) errors.push({ path: `theme.${key}`, message })
          }
          if (errors.length) {
            throw new ValidationError({ errors, global: 'site-settings' }, (req as any)?.t)
          }
        }
        return data
      },
      // Validate + encrypt the central AI API key (docs §21 / rule #7).
      ({ data, originalDoc }) => {
        const ai = data?.ai
        if (ai && typeof ai === 'object') {
          if (ai.enabled !== false && ai.provider && !isAIProvider(ai.provider)) {
            throw new Error(`Unsupported AI provider: ${ai.provider}`)
          }
          // Model ids are provider-specific and there is no bundled catalog to
          // validate them against any more, so switching provider clears the
          // model rather than guessing whether it is still valid. A blank model
          // resolves to the provider default at runtime (src/lib/ai/config.ts)
          // and the admin picker immediately reloads the new provider's live
          // list, so the admin only has to pick one again.
          if (isAIProvider(ai.provider)) {
            const prevProvider = (originalDoc as any)?.ai?.provider
            if (ai.provider !== prevProvider) ai.model = ''
          }
          // The field is a plain Payload text input, so aiApiKey arrives as:
          //  - the mask (admin did not touch the key) -> LEAVE IT ALONE
          //  - '__CLEAR__'                           -> remove the key
          //  - '' (emptied)                          -> remove the key
          //  - an already-encrypted value            -> store as-is
          //  - a plaintext string                    -> encrypt and store
          if (typeof ai.aiApiKey === 'string') {
            if (ai.aiApiKey === AI_KEY_MASK) {
              // Dropping the key from `data` makes Payload omit the column, so
              // the stored ciphertext survives untouched.
              //
              // It must NOT be "restored" from `originalDoc`: that document has
              // been through this field's own `afterRead` above, so it carries
              // the MASK, not the key. Copying it back overwrote the real key
              // with sixteen bullets — every AI call then failed with
              //   TypeError: Cannot convert argument to a ByteString because
              //   the character at index 0 has a value of 8226
              // (reproduced against the live DB; the previous guard had exactly
              // that bug, because `prev` was the mask too).
              delete (ai as Record<string, unknown>).aiApiKey
            } else if (ai.aiApiKey === '__CLEAR__' || ai.aiApiKey.length === 0) {
              ai.aiApiKey = ''
            } else if (!isEncryptedSecret(ai.aiApiKey)) {
              // A Local API caller can legitimately hand back the ciphertext it
              // just read (no user ⇒ no mask); re-encrypting it would make the
              // key undecryptable.
              ai.aiApiKey = encryptSecret(ai.aiApiKey)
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
        return undefined
      },
    ],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: labels['site-settings'].tabs['brand-contact'],
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'companyName',
                  type: 'text',
                  defaultValue: 'Real Estate',
                  required: true,
                  admin: { width: '50%' },
                  label: labels['site-settings'].fields['companyName'],
                },
                {
                  name: 'defaultLanguage',
                  type: 'select',
                  options: [
                    { label: labels['site-settings'].options['defaultLanguage']['0'], value: 'en' },
                    { label: labels['site-settings'].options['defaultLanguage']['1'], value: 'ar' },
                  ],
                  defaultValue: 'en',
                  admin: { width: '50%' },
                  label: labels['site-settings'].fields['defaultLanguage'],
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'logo',
                  type: 'upload',
                  relationTo: 'media',
                  filterOptions: imageOnlyFilterOptions,
                  validate: validateImageOnly,
                  admin: {
                    width: '50%',
                    description: labels['site-settings'].descriptions['logo'],
                  },
                  label: labels['site-settings'].fields['logo'],
                },
                {
                  name: 'favicon',
                  type: 'upload',
                  relationTo: 'media',
                  filterOptions: imageOnlyFilterOptions,
                  validate: validateImageOnly,
                  admin: {
                    width: '50%',
                    description: labels['site-settings'].descriptions['favicon'],
                  },
                  label: labels['site-settings'].fields['favicon'],
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'logoLight',
                  type: 'upload',
                  relationTo: 'media',
                  filterOptions: imageOnlyFilterOptions,
                  validate: validateImageOnly,
                  admin: {
                    width: '50%',
                    description:
                      labels['site-settings'].descriptions[
                        'logoLight.logo-shown-in-light-mode-empty-falls-bac'
                      ],
                  },
                  label: labels['site-settings'].fields['logoLight'],
                },
                {
                  name: 'logoDark',
                  type: 'upload',
                  relationTo: 'media',
                  filterOptions: imageOnlyFilterOptions,
                  validate: validateImageOnly,
                  admin: {
                    width: '50%',
                    description:
                      labels['site-settings'].descriptions[
                        'logoDark.logo-shown-in-dark-mode-empty-falls-back'
                      ],
                  },
                  label: labels['site-settings'].fields['logoDark'],
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'pwaIcon',
                  type: 'upload',
                  relationTo: 'media',
                  filterOptions: imageOnlyFilterOptions,
                  validate: validateImageOnly,
                  admin: {
                    width: '50%',
                    description:
                      labels['site-settings'].descriptions[
                        'pwaIcon.logo-used-as-the-installable-app-icon-au'
                      ],
                  },
                  label: labels['site-settings'].fields['pwaIcon'],
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'phone',
                  type: 'text',
                  admin: { width: '50%' },
                  label: labels['site-settings'].fields['phone'],
                },
                {
                  name: 'whatsapp',
                  type: 'text',
                  admin: { width: '50%' },
                  label: labels['site-settings'].fields['whatsapp'],
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'email',
                  type: 'email',
                  admin: { width: '50%' },
                  label: labels['site-settings'].fields['email'],
                },
                {
                  name: 'address',
                  type: 'text',
                  localized: true,
                  admin: { width: '50%' },
                  label: labels['site-settings'].fields['address'],
                },
              ],
            },
            {
              name: 'socialLinks',
              type: 'array',
              label: labels['site-settings'].fields['socialLinks'],
              fields: [
                {
                  name: 'platform',
                  type: 'text',
                  label: labels['site-settings'].fields['socialLinks.platform'],
                },
                {
                  name: 'url',
                  type: 'text',
                  label: labels['site-settings'].fields['socialLinks.url'],
                },
                {
                  name: 'icon',
                  type: 'text',
                  label: labels['site-settings'].fields['socialLinks.icon'],
                  admin: {
                    description: labels['site-settings'].descriptions['socialLinks.icon'],
                    components: {
                      Field: '@/components/admin/IconPicker#IconPicker',
                    },
                  },
                },
              ],
            },
          ],
        },
        {
          label: labels['site-settings'].tabs['maintenance'],
          fields: [
            {
              name: 'maintenanceMode',
              type: 'checkbox',
              defaultValue: false,
              label: labels['site-settings'].fields['maintenanceMode'],
              admin: {
                description:
                  labels['site-settings'].descriptions[
                    'maintenanceMode.when-enabled-the-public-site-shows-a-mai'
                  ],
              },
            },
            {
              name: 'maintenanceMessage',
              type: 'textarea',
              localized: true,
              label: labels['site-settings'].fields['maintenanceMessage'],
              admin: {
                condition: (data) => data?.maintenanceMode === true,
              },
            },
          ],
        },
        {
          label: labels['site-settings'].tabs['map'],
          fields: [
            {
              name: 'maps',
              type: 'group',
              label: labels['site-settings'].fields['maps'],
              admin: {
                description:
                  labels['site-settings'].descriptions[
                    'maps.select-the-map-engine-used-on-the-public'
                  ],
              },
              fields: [
                {
                  name: 'provider',
                  type: 'select',
                  defaultValue: 'osm',
                  required: true,
                  label: labels['site-settings'].fields['maps.provider'],
                  options: [
                    {
                      label: labels['site-settings'].options['maps.provider']['0'],
                      value: 'osm',
                    },
                    {
                      label: labels['site-settings'].options['maps.provider']['1'],
                      value: 'google',
                    },
                    {
                      label: labels['site-settings'].options['maps.provider']['2'],
                      value: 'maplibre',
                    },
                  ],
                },
                {
                  name: 'googleMapsApiKey',
                  type: 'text',
                  label: labels['site-settings'].fields['maps.googleMapsApiKey'],
                  admin: {
                    condition: (data: any) => data?.maps?.provider === 'google',
                    description:
                      labels['site-settings'].descriptions[
                        'maps.googleMapsApiKey.required-for-the-google-maps-public-prov'
                      ],
                  },
                },
                {
                  name: 'maplibreStyleUrl',
                  type: 'text',
                  label: labels['site-settings'].fields['maps.maplibreStyleUrl'],
                  admin: {
                    condition: (data: any) => data?.maps?.provider === 'maplibre',
                    description:
                      labels['site-settings'].descriptions[
                        'maps.maplibreStyleUrl.a-maplibre-style-json-url-e-g-a-free-dem'
                      ],
                  },
                },
                {
                  name: 'defaultCenterLat',
                  type: 'number',
                  label: labels['site-settings'].fields['maps.defaultCenterLat'],
                  defaultValue: 23.588,
                  min: -90,
                  max: 90,
                },
                {
                  name: 'defaultCenterLng',
                  type: 'number',
                  label: labels['site-settings'].fields['maps.defaultCenterLng'],
                  defaultValue: 58.405,
                  min: -180,
                  max: 180,
                },
                {
                  name: 'defaultZoom',
                  type: 'number',
                  label: labels['site-settings'].fields['maps.defaultZoom'],
                  defaultValue: 12,
                  min: 0,
                  max: 22,
                },
              ],
            },
          ],
        },
        {
          label: labels['site-settings'].tabs['currency'],
          fields: [
            {
              name: 'currency',
              type: 'group',
              label: labels['site-settings'].fields['currency'],
              admin: {
                description:
                  labels['site-settings'].descriptions[
                    'currency.global-platform-currency-property-prices'
                  ],
              },
              fields: [
                {
                  name: 'defaultCurrencyCode',
                  type: 'select',
                  defaultValue: 'OMR',
                  required: true,
                  label: labels['site-settings'].fields['currency.defaultCurrencyCode'],
                  options: dedupe(currencies, (c) => c.code).map((c) => ({
                    label: `${c.code} — ${c.name}`,
                    value: c.code,
                  })),
                },
                {
                  name: 'defaultCountry',
                  type: 'select',
                  defaultValue: 'Oman',
                  label: labels['site-settings'].fields['currency.defaultCountry'],
                  admin: {
                    description:
                      labels['site-settings'].descriptions[
                        'currency.defaultCountry.the-default-country-for-the-platform-currency'
                      ] ?? '',
                    components: {
                      Field: '@/components/admin/CurrencyCountrySelect#default',
                    },
                  },
                  options: dedupe(currencies, (c) => c.country).map((c) => ({
                    label: c.country,
                    value: c.country,
                  })),
                },
                {
                  name: 'defaultCurrencyName',
                  type: 'select',
                  defaultValue: 'Omani Rial',
                  label: labels['site-settings'].fields['currency.defaultCurrencyName'],
                  options: dedupe(currencies, (c) => c.name).map((c) => ({
                    label: c.name,
                    value: c.name,
                  })),
                },
                {
                  name: 'defaultCurrencySymbol',
                  type: 'select',
                  defaultValue: 'ر.ع.',
                  label: labels['site-settings'].fields['currency.defaultCurrencySymbol'],
                  options: dedupe(currencies, (c) => c.symbol).map((c) => ({
                    label: `${c.symbol} — ${c.code}`,
                    value: c.symbol,
                  })),
                },
                {
                  name: 'currencyPosition',
                  type: 'select',
                  label: labels['site-settings'].fields['currency.currencyPosition'],
                  options: [
                    {
                      label: labels['site-settings'].options['currency.currencyPosition']['0'],
                      value: 'before',
                    },
                    {
                      label: labels['site-settings'].options['currency.currencyPosition']['1'],
                      value: 'after',
                    },
                  ],
                  defaultValue: 'before',
                },
                {
                  name: 'currencyDecimalPlaces',
                  type: 'number',
                  defaultValue: 3,
                  min: 0,
                  max: 6,
                  label: labels['site-settings'].fields['currency.currencyDecimalPlaces'],
                },
                {
                  name: 'currencyThousandSeparator',
                  type: 'text',
                  defaultValue: ',',
                  label: labels['site-settings'].fields['currency.currencyThousandSeparator'],
                },
                {
                  name: 'currencyDecimalSeparator',
                  type: 'text',
                  defaultValue: '.',
                  label: labels['site-settings'].fields['currency.currencyDecimalSeparator'],
                },
              ],
            },
          ],
        },
        {
          label: labels['site-settings'].tabs['storage'],
          fields: [
            {
              name: 'storage',
              type: 'group',
              label: labels['site-settings'].fields['storage'],
              admin: {
                description:
                  labels['site-settings'].descriptions[
                    'storage.choose-where-uploaded-media-is-stored-le'
                  ],
              },
              fields: [
                {
                  name: 'provider',
                  type: 'select',
                  defaultValue: '',
                  label: labels['site-settings'].fields['storage.provider'],
                  options: STORAGE_PROVIDER_OPTIONS,
                  admin: {
                    description:
                      labels['site-settings'].descriptions[
                        'storage.provider.select-an-s3-compatible-provider-local-d'
                      ],
                  },
                },
                {
                  name: 'bucket',
                  type: 'text',
                  label: labels['site-settings'].fields['storage.bucket'],
                  required: true,
                  admin: {
                    width: '50%',
                    condition: (data: any) => !!data?.storage?.provider,
                  },
                },
                {
                  name: 'region',
                  type: 'text',
                  label: labels['site-settings'].fields['storage.region'],
                  defaultValue: 'us-east-1',
                  admin: {
                    width: '50%',
                    condition: (data: any) => !!data?.storage?.provider,
                  },
                },
                {
                  name: 'endpoint',
                  type: 'text',
                  label: labels['site-settings'].fields['storage.endpoint'],
                  admin: {
                    width: '100%',
                    condition: (data: any) =>
                      [
                        'minio',
                        'custom',
                        'cloudflare-r2',
                        'digitalocean',
                        'wasabi',
                        'backblaze-b2',
                        'linode',
                      ].includes(data?.storage?.provider),
                    description:
                      labels['site-settings'].descriptions[
                        'storage.endpoint.auto-derived-from-the-provider-region-wh'
                      ],
                  },
                },
                {
                  name: 'accessKeyId',
                  type: 'text',
                  label: labels['site-settings'].fields['storage.accessKeyId'],
                  access: { read: storageSecretRead },
                  admin: {
                    width: '50%',
                    condition: (data: any) => !!data?.storage?.provider,
                  },
                },
                {
                  name: 'secretAccessKey',
                  type: 'text',
                  label: labels['site-settings'].fields['storage.secretAccessKey'],
                  access: { read: storageSecretRead },
                  admin: {
                    width: '50%',
                    condition: (data: any) => !!data?.storage?.provider,
                    description:
                      labels['site-settings'].descriptions[
                        'storage.secretAccessKey.stored-in-the-database-restricted-to-sup'
                      ],
                  },
                },
                {
                  name: 'forcePathStyle',
                  type: 'checkbox',
                  label: labels['site-settings'].fields['storage.forcePathStyle'],
                  defaultValue: true,
                  admin: {
                    condition: (data: any) => !!data?.storage?.provider,
                    description:
                      labels['site-settings'].descriptions[
                        'storage.forcePathStyle.required-for-most-s3-compatible-provider'
                      ],
                  },
                },
                {
                  name: 'publicBaseUrl',
                  type: 'text',
                  label: labels['site-settings'].fields['storage.publicBaseUrl'],
                  admin: {
                    width: '100%',
                    condition: (data: any) => !!data?.storage?.provider,
                    description:
                      labels['site-settings'].descriptions[
                        'storage.publicBaseUrl.optional-cdn-cname-in-front-of-the-bucke'
                      ],
                  },
                },
                {
                  name: 'acl',
                  type: 'select',
                  label: labels['site-settings'].fields['storage.acl'],
                  defaultValue: 'public-read',
                  options: [
                    {
                      label: labels['site-settings'].options['storage.acl']['0'],
                      value: 'public-read',
                    },
                    {
                      label: labels['site-settings'].options['storage.acl']['1'],
                      value: 'private',
                    },
                  ],
                  admin: {
                    condition: (data: any) => !!data?.storage?.provider,
                    description:
                      labels['site-settings'].descriptions[
                        'storage.acl.private-files-are-served-via-short-lived'
                      ],
                  },
                },
              ],
            },
          ],
        },
        {
          label: labels['site-settings'].tabs['theme'],
          fields: [
            {
              name: 'theme',
              type: 'group',
              label: labels['site-settings'].fields['theme'],
              admin: {
                description:
                  labels['site-settings'].descriptions[
                    'theme.all-public-site-colors-and-fonts-are-dri'
                  ],
              },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'primary',
                      type: 'text',
                      defaultValue: '#146356',
                      required: true,
                      label: labels['site-settings'].fields['theme.primary'],
                      admin: {
                        width: '50%',
                        description:
                          labels['site-settings'].descriptions[
                            'theme.primary.the-main-color-used-for-buttons-links-an'
                          ],
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                    {
                      name: 'primaryDark',
                      type: 'text',
                      defaultValue: '#0f4d42',
                      label: labels['site-settings'].fields['theme.primaryDark'],
                      admin: {
                        width: '50%',
                        description:
                          labels['site-settings'].descriptions[
                            'theme.primaryDark.a-darker-shade-of-the-brand-color-used-w'
                          ],
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'primaryLight',
                      type: 'text',
                      defaultValue: '#1f8473',
                      label: labels['site-settings'].fields['theme.primaryLight'],
                      admin: {
                        width: '50%',
                        description:
                          labels['site-settings'].descriptions[
                            'theme.primaryLight.a-lighter-shade-of-the-brand-color-used-'
                          ],
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                    {
                      name: 'primaryContent',
                      type: 'text',
                      defaultValue: '#ffffff',
                      label: labels['site-settings'].fields['theme.primaryContent'],
                      admin: {
                        width: '50%',
                        description:
                          labels['site-settings'].descriptions[
                            'theme.primaryContent.the-color-of-text-and-icons-placed-on-to'
                          ],
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'base100',
                      type: 'text',
                      defaultValue: '#ffffff',
                      label: labels['site-settings'].fields['theme.base100'],
                      admin: {
                        width: '50%',
                        description:
                          labels['site-settings'].descriptions[
                            'theme.base100.the-main-background-color-of-the-site-e-'
                          ],
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                    {
                      name: 'base200',
                      type: 'text',
                      defaultValue: '#f5f7f7',
                      label: labels['site-settings'].fields['theme.base200'],
                      admin: {
                        width: '50%',
                        description:
                          labels['site-settings'].descriptions[
                            'theme.base200.a-slightly-tinted-background-used-for-ca'
                          ],
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'base300',
                      type: 'text',
                      defaultValue: '#e7ecec',
                      label: labels['site-settings'].fields['theme.base300'],
                      admin: {
                        width: '50%',
                        description:
                          labels['site-settings'].descriptions[
                            'theme.base300.the-color-of-lines-borders-and-dividers-'
                          ],
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                    {
                      name: 'baseContent',
                      type: 'text',
                      defaultValue: '#1b2227',
                      label: labels['site-settings'].fields['theme.baseContent'],
                      admin: {
                        width: '50%',
                        description:
                          labels['site-settings'].descriptions[
                            'theme.baseContent.the-default-color-of-reading-text-on-the'
                          ],
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'success',
                      type: 'text',
                      defaultValue: '#12815a',
                      label: labels['site-settings'].fields['theme.success'],
                      admin: {
                        width: '50%',
                        description:
                          labels['site-settings'].descriptions[
                            'theme.success.color-for-confirmation-and-success-notic'
                          ],
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                    {
                      name: 'warning',
                      type: 'text',
                      defaultValue: '#b45309',
                      label: labels['site-settings'].fields['theme.warning'],
                      admin: {
                        width: '50%',
                        description:
                          labels['site-settings'].descriptions[
                            'theme.warning.color-for-caution-and-warning-notices'
                          ],
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'error',
                      type: 'text',
                      defaultValue: '#b42318',
                      label: labels['site-settings'].fields['theme.error'],
                      admin: {
                        width: '50%',
                        description:
                          labels['site-settings'].descriptions[
                            'theme.error.color-for-errors-and-invalid-input'
                          ],
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                    {
                      name: 'info',
                      type: 'text',
                      defaultValue: '#1f6feb',
                      label: labels['site-settings'].fields['theme.info'],
                      admin: {
                        width: '50%',
                        description:
                          labels['site-settings'].descriptions[
                            'theme.info.color-for-neutral-information-and-links'
                          ],
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'secondary',
                      type: 'text',
                      defaultValue: '#1f8473',
                      label: labels['site-settings'].fields['theme.secondary'],
                      admin: {
                        width: '50%',
                        description:
                          labels['site-settings'].descriptions[
                            'theme.secondary.secondary-accents-badges-highlights-empt'
                          ],
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                    {
                      name: 'secondaryContent',
                      type: 'text',
                      defaultValue: '#ffffff',
                      label: labels['site-settings'].fields['theme.secondaryContent'],
                      admin: {
                        width: '50%',
                        description:
                          labels['site-settings'].descriptions[
                            'theme.secondaryContent.text-and-icons-placed-on-top-of-the-seco'
                          ],
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'accent',
                      type: 'text',
                      defaultValue: '#146356',
                      label: labels['site-settings'].fields['theme.accent'],
                      admin: {
                        width: '50%',
                        description:
                          labels['site-settings'].descriptions[
                            'theme.accent.accent-highlights-empty-follows-the-main'
                          ],
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                    {
                      name: 'accentContent',
                      type: 'text',
                      defaultValue: '#ffffff',
                      label: labels['site-settings'].fields['theme.accentContent'],
                      admin: {
                        width: '50%',
                        description:
                          labels['site-settings'].descriptions[
                            'theme.accentContent.text-and-icons-placed-on-top-of-the-acce'
                          ],
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'neutral',
                      type: 'text',
                      defaultValue: '#1b2127',
                      label: labels['site-settings'].fields['theme.neutral'],
                      admin: {
                        width: '50%',
                        description:
                          labels['site-settings'].descriptions[
                            'theme.neutral.neutral-surfaces-footers-dark-sections'
                          ],
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                    {
                      name: 'neutralContent',
                      type: 'text',
                      defaultValue: '#ffffff',
                      label: labels['site-settings'].fields['theme.neutralContent'],
                      admin: {
                        width: '50%',
                        description:
                          labels['site-settings'].descriptions[
                            'theme.neutralContent.text-and-icons-placed-on-top-of-the-neut'
                          ],
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'successContent',
                      type: 'text',
                      defaultValue: '#ffffff',
                      label: labels['site-settings'].fields['theme.successContent'],
                      admin: {
                        width: '50%',
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                    {
                      name: 'warningContent',
                      type: 'text',
                      defaultValue: '#ffffff',
                      label: labels['site-settings'].fields['theme.warningContent'],
                      admin: {
                        width: '50%',
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'errorContent',
                      type: 'text',
                      defaultValue: '#ffffff',
                      label: labels['site-settings'].fields['theme.errorContent'],
                      admin: {
                        width: '50%',
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                    {
                      name: 'infoContent',
                      type: 'text',
                      defaultValue: '#ffffff',
                      label: labels['site-settings'].fields['theme.infoContent'],
                      admin: {
                        width: '50%',
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                  ],
                },
                {
                  type: 'collapsible',
                  label: labels['site-settings'].fields['theme.dark-mode-colors'],
                  admin: {
                    description:
                      labels['site-settings'].descriptions[
                        'theme.applied-when-dark-mode-is-active-data-th'
                      ],
                  },
                  fields: [
                    {
                      type: 'row',
                      fields: [
                        {
                          name: 'darkPrimary',
                          type: 'text',
                          defaultValue: '#19b3a6',
                          label: labels['site-settings'].fields['theme.darkPrimary'],
                          admin: {
                            width: '50%',
                            components: {
                              Field: { path: '@/components/admin/ColorPicker#default' },
                            },
                          },
                        },
                        {
                          name: 'darkPrimaryContent',
                          type: 'text',
                          defaultValue: '#05201d',
                          label: labels['site-settings'].fields['theme.darkPrimaryContent'],
                          admin: {
                            width: '50%',
                            components: {
                              Field: { path: '@/components/admin/ColorPicker#default' },
                            },
                          },
                        },
                      ],
                    },
                    {
                      type: 'row',
                      fields: [
                        {
                          name: 'darkSecondary',
                          type: 'text',
                          defaultValue: '#1f8473',
                          label: labels['site-settings'].fields['theme.darkSecondary'],
                          admin: {
                            width: '50%',
                            components: {
                              Field: { path: '@/components/admin/ColorPicker#default' },
                            },
                          },
                        },
                        {
                          name: 'darkSecondaryContent',
                          type: 'text',
                          defaultValue: '#eafffb',
                          label: labels['site-settings'].fields['theme.darkSecondaryContent'],
                          admin: {
                            width: '50%',
                            components: {
                              Field: { path: '@/components/admin/ColorPicker#default' },
                            },
                          },
                        },
                      ],
                    },
                    {
                      type: 'row',
                      fields: [
                        {
                          name: 'darkAccent',
                          type: 'text',
                          defaultValue: '#19b3a6',
                          label: labels['site-settings'].fields['theme.darkAccent'],
                          admin: {
                            width: '50%',
                            components: {
                              Field: { path: '@/components/admin/ColorPicker#default' },
                            },
                          },
                        },
                        {
                          name: 'darkAccentContent',
                          type: 'text',
                          defaultValue: '#05201d',
                          label: labels['site-settings'].fields['theme.darkAccentContent'],
                          admin: {
                            width: '50%',
                            components: {
                              Field: { path: '@/components/admin/ColorPicker#default' },
                            },
                          },
                        },
                      ],
                    },
                    {
                      type: 'row',
                      fields: [
                        {
                          name: 'darkNeutral',
                          type: 'text',
                          defaultValue: '#1b2127',
                          label: labels['site-settings'].fields['theme.darkNeutral'],
                          admin: {
                            width: '50%',
                            components: {
                              Field: { path: '@/components/admin/ColorPicker#default' },
                            },
                          },
                        },
                        {
                          name: 'darkNeutralContent',
                          type: 'text',
                          defaultValue: '#e2e8f0',
                          label: labels['site-settings'].fields['theme.darkNeutralContent'],
                          admin: {
                            width: '50%',
                            components: {
                              Field: { path: '@/components/admin/ColorPicker#default' },
                            },
                          },
                        },
                      ],
                    },
                    {
                      type: 'row',
                      fields: [
                        {
                          name: 'darkBase100',
                          type: 'text',
                          defaultValue: '#0e1416',
                          label: labels['site-settings'].fields['theme.darkBase100'],
                          admin: {
                            width: '50%',
                            components: {
                              Field: { path: '@/components/admin/ColorPicker#default' },
                            },
                          },
                        },
                        {
                          name: 'darkBase200',
                          type: 'text',
                          defaultValue: '#162023',
                          label: labels['site-settings'].fields['theme.darkBase200'],
                          admin: {
                            width: '50%',
                            components: {
                              Field: { path: '@/components/admin/ColorPicker#default' },
                            },
                          },
                        },
                      ],
                    },
                    {
                      type: 'row',
                      fields: [
                        {
                          name: 'darkBase300',
                          type: 'text',
                          defaultValue: '#1d282c',
                          label: labels['site-settings'].fields['theme.darkBase300'],
                          admin: {
                            width: '50%',
                            components: {
                              Field: { path: '@/components/admin/ColorPicker#default' },
                            },
                          },
                        },
                        {
                          name: 'darkBaseContent',
                          type: 'text',
                          defaultValue: '#e2e8f0',
                          label: labels['site-settings'].fields['theme.darkBaseContent'],
                          admin: {
                            width: '50%',
                            components: {
                              Field: { path: '@/components/admin/ColorPicker#default' },
                            },
                          },
                        },
                      ],
                    },
                    {
                      type: 'row',
                      fields: [
                        {
                          name: 'darkSuccess',
                          type: 'text',
                          defaultValue: '#2fae7e',
                          label: labels['site-settings'].fields['theme.darkSuccess'],
                          admin: {
                            width: '50%',
                            components: {
                              Field: { path: '@/components/admin/ColorPicker#default' },
                            },
                          },
                        },
                        {
                          name: 'darkSuccessContent',
                          type: 'text',
                          defaultValue: '#04140d',
                          label: labels['site-settings'].fields['theme.darkSuccessContent'],
                          admin: {
                            width: '50%',
                            components: {
                              Field: { path: '@/components/admin/ColorPicker#default' },
                            },
                          },
                        },
                      ],
                    },
                    {
                      type: 'row',
                      fields: [
                        {
                          name: 'darkWarning',
                          type: 'text',
                          defaultValue: '#f59e0b',
                          label: labels['site-settings'].fields['theme.darkWarning'],
                          admin: {
                            width: '50%',
                            components: {
                              Field: { path: '@/components/admin/ColorPicker#default' },
                            },
                          },
                        },
                        {
                          name: 'darkWarningContent',
                          type: 'text',
                          defaultValue: '#1a1205',
                          label: labels['site-settings'].fields['theme.darkWarningContent'],
                          admin: {
                            width: '50%',
                            components: {
                              Field: { path: '@/components/admin/ColorPicker#default' },
                            },
                          },
                        },
                      ],
                    },
                    {
                      type: 'row',
                      fields: [
                        {
                          name: 'darkError',
                          type: 'text',
                          defaultValue: '#f0533f',
                          label: labels['site-settings'].fields['theme.darkError'],
                          admin: {
                            width: '50%',
                            components: {
                              Field: { path: '@/components/admin/ColorPicker#default' },
                            },
                          },
                        },
                        {
                          name: 'darkErrorContent',
                          type: 'text',
                          defaultValue: '#1a0603',
                          label: labels['site-settings'].fields['theme.darkErrorContent'],
                          admin: {
                            width: '50%',
                            components: {
                              Field: { path: '@/components/admin/ColorPicker#default' },
                            },
                          },
                        },
                      ],
                    },
                    {
                      type: 'row',
                      fields: [
                        {
                          name: 'darkInfo',
                          type: 'text',
                          defaultValue: '#4f9bff',
                          label: labels['site-settings'].fields['theme.darkInfo'],
                          admin: {
                            width: '50%',
                            components: {
                              Field: { path: '@/components/admin/ColorPicker#default' },
                            },
                          },
                        },
                        {
                          name: 'darkInfoContent',
                          type: 'text',
                          defaultValue: '#031020',
                          label: labels['site-settings'].fields['theme.darkInfoContent'],
                          admin: {
                            width: '50%',
                            components: {
                              Field: { path: '@/components/admin/ColorPicker#default' },
                            },
                          },
                        },
                      ],
                    },
                  ],
                },

                {
                  type: 'row',
                  fields: [
                    {
                      name: 'fontDisplay',
                      type: 'select',
                      defaultValue: "'Google Sans', ui-sans-serif, system-ui, sans-serif",
                      options: [
                        {
                          label: labels['site-settings'].options['theme.fontDisplay']['0'],
                          value: "'Google Sans', ui-sans-serif, system-ui, sans-serif",
                        },
                        {
                          label: labels['site-settings'].options['theme.fontDisplay']['1'],
                          value: "'Noto Sans', ui-sans-serif, system-ui, sans-serif",
                        },
                        {
                          label: labels['site-settings'].options['theme.fontDisplay']['2'],
                          value: 'ui-sans-serif, system-ui, -apple-system, sans-serif',
                        },
                        {
                          label: labels['site-settings'].options['theme.fontDisplay']['3'],
                          value: "Georgia, 'Times New Roman', serif",
                        },
                      ],
                      label: labels['site-settings'].fields['theme.fontDisplay'],
                      admin: {
                        width: '50%',
                        description:
                          labels['site-settings'].descriptions[
                            'theme.fontDisplay.font-used-for-page-titles-and-headings'
                          ],
                      },
                    },
                    {
                      name: 'fontBody',
                      type: 'select',
                      defaultValue: "'Noto Sans', ui-sans-serif, system-ui, sans-serif",
                      options: [
                        {
                          label: labels['site-settings'].options['theme.fontBody']['0'],
                          value: "'Noto Sans', ui-sans-serif, system-ui, sans-serif",
                        },
                        {
                          label: labels['site-settings'].options['theme.fontBody']['1'],
                          value: "'Google Sans', ui-sans-serif, system-ui, sans-serif",
                        },
                        {
                          label: labels['site-settings'].options['theme.fontBody']['2'],
                          value: 'ui-sans-serif, system-ui, -apple-system, sans-serif',
                        },
                        {
                          label: labels['site-settings'].options['theme.fontBody']['3'],
                          value: "Georgia, 'Times New Roman', serif",
                        },
                      ],
                      label: labels['site-settings'].fields['theme.fontBody'],
                      admin: {
                        width: '50%',
                        description:
                          labels['site-settings'].descriptions[
                            'theme.fontBody.font-used-for-paragraphs-and-general-tex'
                          ],
                      },
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: labels['site-settings'].tabs['ai'],
          fields: [
            {
              type: 'group',
              name: 'ai',
              label: labels['site-settings'].fields['ai'],
              admin: {
                description:
                  labels['site-settings'].descriptions[
                    'ai.one-provider-model-powers-every-ai-featu'
                  ],
                components: {
                  afterInput: [{ path: '@/components/admin/AIStatusPanel#default' }],
                },
              },
              fields: [
                {
                  name: 'enabled',
                  type: 'checkbox',
                  defaultValue: true,
                  label: labels['site-settings'].fields['ai.enabled'],
                  access: { read: aiSecretRead, update: aiConfigWrite },
                },
                {
                  name: 'provider',
                  type: 'select',
                  defaultValue: 'google',
                  required: true,
                  label: labels['site-settings'].fields['ai.provider'],
                  options: [
                    { label: labels['site-settings'].options['ai.provider']['0'], value: 'google' },
                    { label: labels['site-settings'].options['ai.provider']['1'], value: 'openai' },
                    {
                      label: labels['site-settings'].options['ai.provider']['2'],
                      value: 'anthropic',
                    },
                    {
                      label: labels['site-settings'].options['ai.provider']['3'],
                      value: 'mistral',
                    },
                    {
                      label: labels['site-settings'].options['ai.provider']['4'],
                      value: 'openrouter',
                    },
                  ],
                  admin: {
                    description:
                      labels['site-settings'].descriptions[
                        'ai.provider.which-ai-service-powers-all-ai-features-'
                      ],
                  },
                  access: { read: aiSecretRead, update: aiConfigWrite },
                },
                {
                  name: 'model',
                  // MUST stay `text`, never `select`. A `select` field is a
                  // Postgres ENUM (`enum_site_settings_ai_model`), so the
                  // database only accepts the option values declared here —
                  // while the live model list is discovered at runtime from the
                  // provider. Declaring the single `''` placeholder made every
                  // real model id fail the INSERT with
                  //   invalid input value for enum enum_site_settings_ai_model
                  // even though the custom `validate` below accepted it. As
                  // `text` the column is a plain varchar and any live id stores.
                  type: 'text',
                  label: labels['site-settings'].fields['ai.model'],
                  required: false,
                  // The choices are fetched live from the provider by the custom
                  // field component below, so nothing is hardcoded and new
                  // provider models appear without a code change. An empty
                  // string means "use the provider default" (`DEFAULT_MODELS`).
                  validate: (val: unknown) => {
                    if (val === undefined || val === null || val === '') return true
                    if (typeof val === 'string' && val.trim().length > 0) return true
                    return 'Invalid model string.'
                  },
                  admin: {
                    condition: (data: any) => !!data?.ai?.provider,
                    description:
                      labels['site-settings'].descriptions[
                        'ai.model.select-a-multimodal-model-or-leave-as-au'
                      ],
                    width: '50%',
                    // Replaces the static select UI: lists EVERY model the
                    // provider account can use, fetched live from
                    // /api/ai/models for the chosen provider.
                    components: {
                      Field: '@/components/admin/AIModelSelect#default',
                    },
                  },
                  access: { read: aiSecretRead, update: aiConfigWrite },
                },
                {
                  name: 'aiApiKey',
                  type: 'text',
                  label: labels['site-settings'].fields['ai.aiApiKey'],
                  required: false,
                  access: { read: aiSecretRead, update: aiConfigWrite },
                  hooks: {
                    // Default Payload text input: the stored ciphertext must
                    // never reach the browser, so authenticated reads return a
                    // mask. Local API reads (no user) — used by the server-side
                    // AI resolver — still get the real value.
                    afterRead: [
                      ({ value, req }) =>
                        req?.user && typeof value === 'string' && value.length > 0
                          ? AI_KEY_MASK
                          : value,
                    ],
                  },
                  admin: {
                    condition: (data: any) => !!data?.ai?.provider,
                    description:
                      labels['site-settings'].descriptions[
                        'ai.aiApiKey.the-secret-api-key-for-the-provider-abov'
                      ],
                  },
                },
              ],
            },
          ],
        },
        {
          // Oman PDPL + Royal Decree 79/2025 disclosure data. Rendered on the
          // public privacy policy page (see docs/oman-regulatory-compliance-audit.md).
          label: labels['site-settings'].tabs['legal'],
          fields: [
            {
              type: 'group',
              name: 'legal',
              label: labels['site-settings'].fields['legalSection'],
              admin: {
                description:
                  labels['site-settings'].descriptions[
                    'legalSection.oman-pdpl-requires-the-controller-ident'
                  ],
              },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'companyCrNumber',
                      type: 'text',
                      admin: { width: '50%' },
                      label: labels['site-settings'].fields['companyCrNumber'],
                    },
                    {
                      name: 'registeredAddress',
                      type: 'text',
                      localized: true,
                      admin: { width: '50%' },
                      label: labels['site-settings'].fields['registeredAddress'],
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'dpoName',
                      type: 'text',
                      localized: true,
                      admin: { width: '33.333%' },
                      label: labels['site-settings'].fields['dpoName'],
                    },
                    {
                      name: 'dpoEmail',
                      type: 'email',
                      admin: { width: '33.333%' },
                      label: labels['site-settings'].fields['dpoEmail'],
                    },
                    {
                      name: 'dpoPhone',
                      type: 'text',
                      admin: { width: '33.333%' },
                      label: labels['site-settings'].fields['dpoPhone'],
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'privacyPolicyVersion',
                      type: 'text',
                      defaultValue: '1.0',
                      admin: {
                        width: '50%',
                        description:
                          labels['site-settings'].descriptions[
                            'privacyPolicyVersion.bumped-whenever-the-privacy-not'
                          ],
                      },
                      label: labels['site-settings'].fields['privacyPolicyVersion'],
                    },
                    {
                      name: 'privacyPolicyUpdatedAt',
                      type: 'date',
                      admin: { width: '50%', date: { pickerAppearance: 'dayOnly' } },
                      label: labels['site-settings'].fields['privacyPolicyUpdatedAt'],
                    },
                  ],
                },
              ],
            },
          ],
        },
            {
              label: labels['site-settings'].tabs['page-seo'],
              fields: [
                {
                  name: 'pageSeo',
                  type: 'array',
                  label: labels['site-settings'].fields['page-seo.section'],
                  admin: {
                    description: labels['site-settings'].descriptions['pageSeo'],
                  },
                  fields: [
                    {
                      name: 'key',
                      type: 'select',
                      label: labels['site-settings'].fields['page-seo.key'],
                      required: true,
                      options: [
                        { label: 'Home', value: 'home' },
                        { label: 'About', value: 'about' },
                        { label: 'Agents', value: 'agents' },
                        { label: 'Become an Agent', value: 'become-agent' },
                        { label: 'Contact', value: 'contact' },
                        { label: 'Developers', value: 'developers' },
                        { label: 'Favorites', value: 'favorites' },
                        { label: 'Locations', value: 'locations' },
                        { label: 'Privacy Policy', value: 'privacy' },
                        { label: 'Projects', value: 'projects' },
                        { label: 'Properties', value: 'properties' },
                        { label: 'Property Search', value: 'properties-search' },
                        { label: 'Terms of Service', value: 'terms' },
                      ],
                    },
                    {
                      name: 'title',
                      type: 'text',
                      localized: true,
                      label: labels['site-settings'].fields['page-seo.title'],
                    },
                    {
                      name: 'description',
                      type: 'textarea',
                      localized: true,
                      label: labels['site-settings'].fields['page-seo.description'],
                    },
                    {
                      name: 'ogImage',
                      type: 'upload',
                      relationTo: 'media',
                      filterOptions: imageOnlyFilterOptions,
                      validate: validateImageOnly,
                      admin: {
                        description: labels['site-settings'].descriptions['pageSeo.ogImage'],
                      },
                      label: labels['site-settings'].fields['page-seo.ogImage'],
                    },
                  ],
                  validate: (value: unknown) => {
                    const rows = Array.isArray(value)
                      ? (value as Array<{ key?: string }>)
                      : []
                    const seen = new Set<string>()
                    for (const row of rows) {
                      const k = row?.key
                      if (k) {
                        if (seen.has(k)) {
                          return `Duplicate page key "${k}". Each page may only have one SEO override.`
                        }
                        seen.add(k)
                      }
                    }
                    return true
                  },
                },
              ],
            },
          ],
        },
      ],
}
