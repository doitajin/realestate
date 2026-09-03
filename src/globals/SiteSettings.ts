import type { GlobalConfig, FieldAccess } from 'payload'
import { ValidationError } from 'payload'
import { validateThemeField } from '@/lib/themeValidation'
import { STORAGE_PROVIDER_OPTIONS } from '@/lib/storageProviders'
import { invalidateStorageConfig } from '@/lib/storageConfig'
import { invalidateCurrencyConfig } from '@/lib/format'
import { encryptSecret } from '@/lib/ai/crypto'
import {
  isAIProvider,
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
  label: { en: 'Site Settings', ar: 'إعدادات الموقع' },
  admin: {
    group: { en: 'System & Settings', ar: 'النظام والإعدادات' },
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
        return undefined
      },
    ],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: { en: 'Brand & Contact', ar: 'العلامة التجارية والتواصل' },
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
                  label: { en: 'Company Name', ar: 'اسم الشركة' },
                },
                {
                  name: 'defaultLanguage',
                  type: 'select',
                  options: [
                    { label: { en: 'English', ar: 'إنجليزي' }, value: 'en' },
                    { label: { en: 'Arabic', ar: 'عربي' }, value: 'ar' },
                  ],
                  defaultValue: 'en',
                  admin: { width: '50%' },
                  label: { en: 'Default Language', ar: 'اللغة الافتراضية' },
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
                  admin: { width: '50%' },
                  label: { en: 'Logo', ar: 'الشعار' },
                },
                {
                  name: 'favicon',
                  type: 'upload',
                  relationTo: 'media',
                  admin: { width: '50%' },
                  label: { en: 'Favicon', ar: 'أيقونة الموقع' },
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
                  admin: {
                    width: '50%',
                    description: {
                      en: 'Logo shown in light mode. Empty = falls back to Logo.',
                      ar: 'الشعار المعروض في الوضع الفاتح. فارغ = يستخدم الشعار الافتراضي.',
                    },
                  },
                  label: { en: 'Logo (light mode)', ar: 'الشعار (الوضع الفاتح)' },
                },
                {
                  name: 'logoDark',
                  type: 'upload',
                  relationTo: 'media',
                  admin: {
                    width: '50%',
                    description: {
                      en: 'Logo shown in dark mode. Empty = falls back to Logo.',
                      ar: 'الشعار المعروض في الوضع الداكن. فارغ = يستخدم الشعار الافتراضي.',
                    },
                  },
                  label: { en: 'Logo (dark mode)', ar: 'الشعار (الوضع الداكن)' },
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
                  admin: {
                    width: '50%',
                    description: {
                      en: 'Logo used as the installable app icon — automatically resized to 192/512px squares (never cropped). Falls back to the built-in icon when empty.',
                      ar: 'الشعار المستخدم كأيقونة التطبيق — يُعاد تحجيمه تلقائيًا إلى مربعات 192/512 بكسل (دون قص). تُستخدم الأيقونة الافتراضية عند الترك فارغًا.',
                    },
                  },
                  label: { en: 'PWA Install Icon', ar: 'أيقونة التثبيت (PWA)' },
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
                  label: { en: 'Phone', ar: 'الهاتف' },
                },
                {
                  name: 'whatsapp',
                  type: 'text',
                  admin: { width: '50%' },
                  label: { en: 'WhatsApp', ar: 'واتساب' },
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
                  label: { en: 'Email', ar: 'البريد الإلكتروني' },
                },
                {
                  name: 'address',
                  type: 'text',
                  admin: { width: '50%' },
                  label: { en: 'Address', ar: 'العنوان' },
                },
              ],
            },
            {
              name: 'socialLinks',
              type: 'array',
              label: { en: 'Social Links', ar: 'روابط التواصل الاجتماعي' },
              fields: [
                { name: 'platform', type: 'text', label: { en: 'Platform', ar: 'المنصة' } },
                { name: 'url', type: 'text', label: { en: 'URL', ar: 'الرابط' } },
              ],
            },
          ],
        },
        {
          label: { en: 'Maintenance', ar: 'الصيانة' },
          fields: [
            {
              name: 'maintenanceMode',
              type: 'checkbox',
              defaultValue: false,
              label: { en: 'Maintenance Mode', ar: 'وضع الصيانة' },
              admin: {
                description: {
                  en: 'When enabled, the public site shows a maintenance page and non-admin access is blocked.',
                  ar: 'عند التفعيل، يعرض الموقع العام صفحة صيانة ويُحظر الوصول لغير المديرين.',
                },
              },
            },
            {
              name: 'maintenanceMessage',
              type: 'textarea',
              label: { en: 'Maintenance Message', ar: 'رسالة الصيانة' },
              admin: {
                condition: (data) => data?.maintenanceMode === true,
              },
            },
          ],
        },
        {
          label: { en: 'Map', ar: 'الخريطة' },
          fields: [
            {
              name: 'maps',
              type: 'group',
              label: { en: 'Map Integration', ar: 'تكامل الخريطة' },
              admin: {
                description: {
                  en: 'Select the map engine used on the public site and the admin location picker defaults. OpenStreetMap works without any key; Google / MapLibre require their credentials.',
                  ar: 'اختر محرك الخريطة المستخدم في الموقع العام وافتراضيات منتقي الموقع في لوحة الإدارة. يعمل OpenStreetMap بدون أي مفتاح؛ بينما تتطلب Google وMapLibre بيانات الاعتماد الخاصة بهما.',
                },
              },
              fields: [
                {
                  name: 'provider',
                  type: 'select',
                  defaultValue: 'osm',
                  required: true,
                  label: { en: 'Public Map Provider', ar: 'مزود الخريطة العام' },
                  options: [
                    {
                      label: { en: 'OpenStreetMap (Leaflet)', ar: 'OpenStreetMap (Leaflet)' },
                      value: 'osm',
                    },
                    { label: { en: 'Google Maps', ar: 'خرائط Google' }, value: 'google' },
                    { label: { en: 'MapLibre GL', ar: 'MapLibre GL' }, value: 'maplibre' },
                  ],
                },
                {
                  name: 'googleMapsApiKey',
                  type: 'text',
                  label: { en: 'Google Maps API Key', ar: 'مفتاح API لخرائط Google' },
                  admin: {
                    condition: (data: any) => data?.maps?.provider === 'google',
                    description: {
                      en: 'Required for the Google Maps public provider.',
                      ar: 'مطلوب لمزود خرائط Google العام.',
                    },
                  },
                },
                {
                  name: 'maplibreStyleUrl',
                  type: 'text',
                  label: { en: 'MapLibre Style URL', ar: 'رابط نمط MapLibre' },
                  admin: {
                    condition: (data: any) => data?.maps?.provider === 'maplibre',
                    description: {
                      en: 'A MapLibre style JSON URL (e.g. a free demo style). Falls back to OSM raster if empty.',
                      ar: 'رابط JSON لنمط MapLibre (مثل نمط تجريبي مجاني). يعود إلى OSM إذا كان فارغاً.',
                    },
                  },
                },
                {
                  name: 'defaultCenterLat',
                  type: 'number',
                  label: { en: 'Default Center Latitude', ar: 'خط العرض المركزي الافتراضي' },
                  defaultValue: 23.588,
                  min: -90,
                  max: 90,
                },
                {
                  name: 'defaultCenterLng',
                  type: 'number',
                  label: { en: 'Default Center Longitude', ar: 'خط الطول المركزي الافتراضي' },
                  defaultValue: 58.405,
                  min: -180,
                  max: 180,
                },
                {
                  name: 'defaultZoom',
                  type: 'number',
                  label: { en: 'Default Zoom', ar: 'مستوى التكبير الافتراضي' },
                  defaultValue: 12,
                  min: 0,
                  max: 22,
                },
              ],
            },
          ],
        },
        {
          label: { en: 'Currency', ar: 'العملة' },
          fields: [
            {
              name: 'currency',
              type: 'group',
              label: { en: 'Currency Settings', ar: 'إعدادات العملة' },
              admin: {
                description: {
                  en: 'Global platform currency. Property prices are stored as numeric values and rendered using this configuration (spec §17). Changing this affects all displayed prices.',
                  ar: 'عملة المنصة العامة. تُخزن أسعار العقارات كقيم رقمية وتُعرض باستخدام هذا الإعداد (المواصفة §17). يؤثر التغيير على جميع الأسعار المعروضة.',
                },
              },
              fields: [
                {
                  name: 'defaultCurrencyCode',
                  type: 'text',
                  defaultValue: 'OMR',
                  required: true,
                  label: { en: 'Currency Code', ar: 'رمز العملة' },
                },
                {
                  name: 'defaultCurrencyName',
                  type: 'text',
                  defaultValue: 'Omani Rial',
                  label: { en: 'Currency Name', ar: 'اسم العملة' },
                },
                {
                  name: 'defaultCurrencySymbol',
                  type: 'text',
                  defaultValue: 'ر.ع.',
                  label: { en: 'Currency Symbol', ar: 'رمز العملة' },
                },
                {
                  name: 'currencyPosition',
                  type: 'select',
                  label: { en: 'Currency Position', ar: 'موضع العملة' },
                  options: [
                    { label: { en: 'Before', ar: 'قبل' }, value: 'before' },
                    { label: { en: 'After', ar: 'بعد' }, value: 'after' },
                  ],
                  defaultValue: 'before',
                },
                {
                  name: 'currencyDecimalPlaces',
                  type: 'number',
                  defaultValue: 3,
                  min: 0,
                  max: 6,
                  label: { en: 'Decimal Places', ar: 'المنازل العشرية' },
                },
                {
                  name: 'currencyThousandSeparator',
                  type: 'text',
                  defaultValue: ',',
                  label: { en: 'Thousand Separator', ar: 'فاصل الآلاف' },
                },
                {
                  name: 'currencyDecimalSeparator',
                  type: 'text',
                  defaultValue: '.',
                  label: { en: 'Decimal Separator', ar: 'فاصل الكسور' },
                },
              ],
            },
          ],
        },
        {
          label: { en: 'Storage', ar: 'التخزين' },
          fields: [
            {
              name: 'storage',
              type: 'group',
              label: { en: 'Media Storage', ar: 'تخزين الوسائط' },
              admin: {
                description: {
                  en: 'Choose where uploaded media is stored. Leave the provider empty to keep using local disk (the default). When a provider is selected, media uploads go to that S3-compatible bucket.',
                  ar: 'اختر أين يتم تخزين الوسائط المرفوعة. اترك المزود فارغاً للاستمرار في استخدام القرص المحلي (الافتراضي). عند اختيار مزود، تنتقل مرفقات الوسائط إلى حاوية S3 المتوافقة.',
                },
              },
              fields: [
                {
                  name: 'provider',
                  type: 'select',
                  defaultValue: '',
                  label: { en: 'Storage Provider', ar: 'مزود التخزين' },
                  options: STORAGE_PROVIDER_OPTIONS,
                  admin: {
                    description: {
                      en: 'Select an S3-compatible provider. "Local disk (default)" keeps media on the server as today.',
                      ar: 'اختر مزوداً متوافقاً مع S3. "القرص المحلي (افتراضي)" يحتفظ بالوسائط على الخادم كالمعتاد.',
                    },
                  },
                },
                {
                  name: 'bucket',
                  type: 'text',
                  label: { en: 'Bucket Name', ar: 'اسم الحاوية' },
                  required: true,
                  admin: {
                    width: '50%',
                    condition: (data: any) => !!data?.storage?.provider,
                  },
                },
                {
                  name: 'region',
                  type: 'text',
                  label: { en: 'Region', ar: 'المنطقة' },
                  defaultValue: 'us-east-1',
                  admin: {
                    width: '50%',
                    condition: (data: any) => !!data?.storage?.provider,
                  },
                },
                {
                  name: 'endpoint',
                  type: 'text',
                  label: { en: 'Endpoint (optional)', ar: 'نقطة النهاية (اختياري)' },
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
                    description: {
                      en: 'Auto-derived from the provider + region when blank (e.g. https://<region>.digitaloceanspaces.com). Override for MinIO or a custom endpoint.',
                      ar: 'يُشتق تلقائياً من المزود والمنطقة عند تركه فارغاً (مثل: https://<region>.digitaloceanspaces.com). تجاوزه لـ MinIO أو نقطة نهاية مخصصة.',
                    },
                  },
                },
                {
                  name: 'accessKeyId',
                  type: 'text',
                  label: { en: 'Access Key ID', ar: 'معرف مفتاح الوصول' },
                  access: { read: storageSecretRead },
                  admin: {
                    width: '50%',
                    condition: (data: any) => !!data?.storage?.provider,
                  },
                },
                {
                  name: 'secretAccessKey',
                  type: 'text',
                  label: { en: 'Secret Access Key', ar: 'مفتاح الوصول السري' },
                  access: { read: storageSecretRead },
                  admin: {
                    width: '50%',
                    condition: (data: any) => !!data?.storage?.provider,
                    description: {
                      en: 'Stored in the database. Restricted to super_admin. Encrypt before production use.',
                      ar: 'مخزن في قاعدة البيانات. مقيد بـ super_admin. شفّره قبل الاستخدام الإنتاجي.',
                    },
                  },
                },
                {
                  name: 'forcePathStyle',
                  type: 'checkbox',
                  label: { en: 'Force Path-Style URLs', ar: 'فرض روابط بنمط المسار' },
                  defaultValue: true,
                  admin: {
                    condition: (data: any) => !!data?.storage?.provider,
                    description: {
                      en: 'Required for most S3-compatible providers (R2, DO, Wasabi, etc). Leave on except for AWS S3.',
                      ar: 'مطلوب لمعظم مزودي S3 المتوافقين (R2، DO، Wasabi، إلخ). اتركه مفعّلاً باستثناء AWS S3.',
                    },
                  },
                },
                {
                  name: 'publicBaseUrl',
                  type: 'text',
                  label: { en: 'Public Base URL (optional)', ar: 'الرابط الأساسي العام (اختياري)' },
                  admin: {
                    width: '100%',
                    condition: (data: any) => !!data?.storage?.provider,
                    description: {
                      en: 'Optional CDN/CNAME in front of the bucket. Used to build public file URLs. Leave blank to use the endpoint.',
                      ar: 'CDN/CNAME اختياري أمام الحاوية. يُستخدم لبناء روابط الملفات العامة. اتركه فارغاً لاستخدام نقطة النهاية.',
                    },
                  },
                },
                {
                  name: 'acl',
                  type: 'select',
                  label: { en: 'Access Control', ar: 'التحكم في الوصول' },
                  defaultValue: 'public-read',
                  options: [
                    { label: { en: 'Public read', ar: 'قراءة عامة' }, value: 'public-read' },
                    {
                      label: { en: 'Private (signed URLs)', ar: 'خاص (روابط موقّعة)' },
                      value: 'private',
                    },
                  ],
                  admin: {
                    condition: (data: any) => !!data?.storage?.provider,
                    description: {
                      en: 'Private files are served via short-lived signed URLs.',
                      ar: 'تخدم الملفات الخاصة عبر روابط موقّعة قصيرة الأجل.',
                    },
                  },
                },
              ],
            },
          ],
        },
        {
          label: { en: 'Theme', ar: 'السمة' },
          fields: [
            {
              name: 'theme',
              type: 'group',
              label: { en: 'Frontend Theme', ar: 'سمة الواجهة الأمامية' },
              admin: {
                description: {
                  en: 'All public-site colors and fonts are driven from here. Changes apply without a code deploy. Brand rules (muted green accent, no AI-purple) are enforced on save.',
                  ar: 'جميع ألوان وخطوط الموقع العام تُدار من هنا. التغييرات تُطبق بدون نشر كود. تُفرض قواعد العلامة التجارية (لون أخضر مكتوم، بدون AI-purple) عند الحفظ.',
                },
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
                      label: { en: 'Brand color (main)', ar: 'لون العلامة (الرئيسي)' },
                      admin: {
                        width: '50%',
                        description: {
                          en: 'The main color used for buttons, links and key highlights across the site.',
                          ar: 'اللون الرئيسي المستخدم للأزرار والروابط والإبرازات الرئيسية في الموقع.',
                        },
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                    {
                      name: 'primaryDark',
                      type: 'text',
                      defaultValue: '#0f4d42',
                      label: {
                        en: 'Brand color (darker — hover & pressed)',
                        ar: 'لون العلامة (داكن — تمرير وضغط)',
                      },
                      admin: {
                        width: '50%',
                        description: {
                          en: 'A darker shade of the brand color, used when buttons are hovered or pressed.',
                          ar: 'درجة أغمق من لون العلامة، تُستخدم عند تمرير أو ضغط الأزرار.',
                        },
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
                      label: {
                        en: 'Brand color (lighter — focus ring)',
                        ar: 'لون العلامة (فاتح — حلقة التركيز)',
                      },
                      admin: {
                        width: '50%',
                        description: {
                          en: 'A lighter shade of the brand color, used for input focus outlines.',
                          ar: 'درجة أفتح من لون العلامة، تُستخدم لحدود التركيز على المدخلات.',
                        },
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                    {
                      name: 'primaryContent',
                      type: 'text',
                      defaultValue: '#ffffff',
                      label: {
                        en: 'Text color on brand buttons',
                        ar: 'لون النص على أزرار العلامة',
                      },
                      admin: {
                        width: '50%',
                        description: {
                          en: 'The color of text and icons placed on top of the brand color.',
                          ar: 'لون النص والأيقونات الموضوعة فوق لون العلامة.',
                        },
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
                      label: { en: 'Page background', ar: 'خلفية الصفحة' },
                      admin: {
                        width: '50%',
                        description: {
                          en: 'The main background color of the site (e.g. white).',
                          ar: 'لون الخلفية الرئيسي للموقع (مثل: أبيض).',
                        },
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                    {
                      name: 'base200',
                      type: 'text',
                      defaultValue: '#f5f7f7',
                      label: { en: 'Card & panel background', ar: 'خلفية البطاقات والألواح' },
                      admin: {
                        width: '50%',
                        description: {
                          en: 'A slightly tinted background used for cards, panels and soft sections.',
                          ar: 'خلفية مائلة قليلاً تُستخدم للبطاقات والألواح والأقسام الناعمة.',
                        },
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
                      label: { en: 'Borders & dividers', ar: 'الحدود والفواصل' },
                      admin: {
                        width: '50%',
                        description: {
                          en: 'The color of lines, borders and dividers between elements.',
                          ar: 'لون الخطوط والحدود والفواصل بين العناصر.',
                        },
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                    {
                      name: 'baseContent',
                      type: 'text',
                      defaultValue: '#1b2227',
                      label: { en: 'Body text color', ar: 'لون نص المحتوى' },
                      admin: {
                        width: '50%',
                        description: {
                          en: 'The default color of reading text on the page.',
                          ar: 'اللون الافتراضي لنص القراءة في الصفحة.',
                        },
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
                      label: { en: 'Success messages', ar: 'رسائل النجاح' },
                      admin: {
                        width: '50%',
                        description: {
                          en: 'Color for confirmation and success notices (e.g. "Saved").',
                          ar: 'لون رسائل التأكيد والنجاح (مثل: "تم الحفظ").',
                        },
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                    {
                      name: 'warning',
                      type: 'text',
                      defaultValue: '#b45309',
                      label: { en: 'Warning messages', ar: 'رسائل التحذير' },
                      admin: {
                        width: '50%',
                        description: {
                          en: 'Color for caution and warning notices.',
                          ar: 'لون رسائل التنبيه والتحذير.',
                        },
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
                      label: { en: 'Error messages', ar: 'رسائل الخطأ' },
                      admin: {
                        width: '50%',
                        description: {
                          en: 'Color for errors and invalid input.',
                          ar: 'لون الأخطاء والمدخلات غير الصالحة.',
                        },
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                    {
                      name: 'info',
                      type: 'text',
                      defaultValue: '#1f6feb',
                      label: { en: 'Info messages', ar: 'رسائل المعلومات' },
                      admin: {
                        width: '50%',
                        description: {
                          en: 'Color for neutral information and links.',
                          ar: 'لون المعلومات المحايدة والروابط.',
                        },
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
                      label: { en: 'Secondary color', ar: 'اللون الثانوي' },
                      admin: {
                        width: '50%',
                        description: {
                          en: 'Secondary accents (badges, highlights). Empty = follows the lighter brand color.',
                          ar: 'تمييزات ثانوية (شارات، إبرازات). فارغ = يتبع لون العلامة الفاتح.',
                        },
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                    {
                      name: 'secondaryContent',
                      type: 'text',
                      defaultValue: '#ffffff',
                      label: { en: 'Text on secondary color', ar: 'النص على اللون الثانوي' },
                      admin: {
                        width: '50%',
                        description: {
                          en: 'Text and icons placed on top of the secondary color.',
                          ar: 'النص والأيقونات الموضوعة فوق اللون الثانوي.',
                        },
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
                      label: { en: 'Accent color', ar: 'لون التمييز' },
                      admin: {
                        width: '50%',
                        description: {
                          en: 'Accent highlights. Empty = follows the main brand color.',
                          ar: 'إبرازات التمييز. فارغ = يتبع لون العلامة الرئيسي.',
                        },
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                    {
                      name: 'accentContent',
                      type: 'text',
                      defaultValue: '#ffffff',
                      label: { en: 'Text on accent color', ar: 'النص على لون التمييز' },
                      admin: {
                        width: '50%',
                        description: {
                          en: 'Text and icons placed on top of the accent color.',
                          ar: 'النص والأيقونات الموضوعة فوق لون التمييز.',
                        },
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
                      label: { en: 'Neutral color', ar: 'اللون المحايد' },
                      admin: {
                        width: '50%',
                        description: {
                          en: 'Neutral surfaces (footers, dark sections).',
                          ar: 'أسطح محايدة (تذييلات، أقسام داكنة).',
                        },
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                    {
                      name: 'neutralContent',
                      type: 'text',
                      defaultValue: '#ffffff',
                      label: { en: 'Text on neutral color', ar: 'النص على اللون المحايد' },
                      admin: {
                        width: '50%',
                        description: {
                          en: 'Text and icons placed on top of the neutral color.',
                          ar: 'النص والأيقونات الموضوعة فوق اللون المحايد.',
                        },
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
                      label: { en: 'Text on success color', ar: 'النص على لون النجاح' },
                      admin: {
                        width: '50%',
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                    {
                      name: 'warningContent',
                      type: 'text',
                      defaultValue: '#ffffff',
                      label: { en: 'Text on warning color', ar: 'النص على لون التحذير' },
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
                      label: { en: 'Text on error color', ar: 'النص على لون الخطأ' },
                      admin: {
                        width: '50%',
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                    {
                      name: 'infoContent',
                      type: 'text',
                      defaultValue: '#ffffff',
                      label: { en: 'Text on info color', ar: 'النص على لون المعلومات' },
                      admin: {
                        width: '50%',
                        components: { Field: { path: '@/components/admin/ColorPicker#default' } },
                      },
                    },
                  ],
                },
                {
                  type: 'collapsible',
                  label: { en: 'Dark mode colors', ar: 'ألوان الوضع الداكن' },
                  admin: {
                    description: {
                      en: 'Applied when dark mode is active (data-theme="dark"). Empty = static dark defaults.',
                      ar: 'تُطبق عند تفعيل الوضع الداكن. فارغ = القيم الداكنة الافتراضية.',
                    },
                  },
                  fields: [
                    {
                      type: 'row',
                      fields: [
                        {
                          name: 'darkPrimary',
                          type: 'text',
                          defaultValue: '#19b3a6',
                          label: { en: 'Brand color — dark', ar: 'لون العلامة — داكن' },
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
                          label: { en: 'Text on brand — dark', ar: 'النص على العلامة — داكن' },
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
                          label: { en: 'Secondary — dark', ar: 'الثانوي — داكن' },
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
                          label: { en: 'Text on secondary — dark', ar: 'النص على الثانوي — داكن' },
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
                          label: { en: 'Accent — dark', ar: 'التمييز — داكن' },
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
                          label: { en: 'Text on accent — dark', ar: 'النص على التمييز — داكن' },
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
                          label: { en: 'Neutral — dark', ar: 'المحايد — داكن' },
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
                          label: { en: 'Text on neutral — dark', ar: 'النص على المحايد — داكن' },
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
                          label: { en: 'Page background — dark', ar: 'خلفية الصفحة — داكن' },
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
                          label: { en: 'Cards — dark', ar: 'البطاقات — داكن' },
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
                          label: { en: 'Borders — dark', ar: 'الحدود — داكن' },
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
                          label: { en: 'Body text — dark', ar: 'نص المحتوى — داكن' },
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
                          label: { en: 'Success — dark', ar: 'النجاح — داكن' },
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
                          label: { en: 'Text on success — dark', ar: 'النص على النجاح — داكن' },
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
                          label: { en: 'Warning — dark', ar: 'التحذير — داكن' },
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
                          label: { en: 'Text on warning — dark', ar: 'النص على التحذير — داكن' },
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
                          label: { en: 'Error — dark', ar: 'الخطأ — داكن' },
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
                          label: { en: 'Text on error — dark', ar: 'النص على الخطأ — داكن' },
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
                          label: { en: 'Info — dark', ar: 'المعلومات — داكن' },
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
                          label: { en: 'Text on info — dark', ar: 'النص على المعلومات — داكن' },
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
                          label: { en: 'Google Sans', ar: 'Google Sans' },
                          value: "'Google Sans', ui-sans-serif, system-ui, sans-serif",
                        },
                        {
                          label: { en: 'Noto Sans', ar: 'Noto Sans' },
                          value: "'Noto Sans', ui-sans-serif, system-ui, sans-serif",
                        },
                        {
                          label: { en: 'System UI', ar: 'خط النظام' },
                          value: 'ui-sans-serif, system-ui, -apple-system, sans-serif',
                        },
                        {
                          label: { en: 'Georgia (serif)', ar: 'Georgia (سيريف)' },
                          value: "Georgia, 'Times New Roman', serif",
                        },
                      ],
                      label: { en: 'Headings font', ar: 'خط العناوين' },
                      admin: {
                        width: '50%',
                        description: {
                          en: 'Font used for page titles and headings.',
                          ar: 'الخط المستخدم لعناوين الصفحات والعناوين الرئيسية.',
                        },
                      },
                    },
                    {
                      name: 'fontBody',
                      type: 'select',
                      defaultValue: "'Noto Sans', ui-sans-serif, system-ui, sans-serif",
                      options: [
                        {
                          label: { en: 'Noto Sans', ar: 'Noto Sans' },
                          value: "'Noto Sans', ui-sans-serif, system-ui, sans-serif",
                        },
                        {
                          label: { en: 'Google Sans', ar: 'Google Sans' },
                          value: "'Google Sans', ui-sans-serif, system-ui, sans-serif",
                        },
                        {
                          label: { en: 'System UI', ar: 'خط النظام' },
                          value: 'ui-sans-serif, system-ui, -apple-system, sans-serif',
                        },
                        {
                          label: { en: 'Georgia (serif)', ar: 'Georgia (سيريف)' },
                          value: "Georgia, 'Times New Roman', serif",
                        },
                      ],
                      label: { en: 'Body text font', ar: 'خط النص الأساسي' },
                      admin: {
                        width: '50%',
                        description: {
                          en: 'Font used for paragraphs and general text.',
                          ar: 'الخط المستخدم للفقرات والنص العام.',
                        },
                      },
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: { en: 'AI', ar: 'الذكاء الاصطناعي' },
          fields: [
            {
              type: 'group',
              name: 'ai',
              label: { en: 'Central AI Configuration', ar: 'إعداد الذكاء الاصطناعي المركزي' },
              admin: {
                description: {
                  en: 'One provider + model powers EVERY AI feature on the portal (property content generation, translation, the listing assistant, and the customer chatbot). There are no per-page model settings. Provider and model are selected here only; if no API key is stored, the AI_API_KEY from the .env file is used as backup.',
                  ar: 'مزود ونموذج واحد يدعمان كل ميزات الذكاء الاصطناعي في البوابة (توليد محتوى العقارات، الترجمة، مساعد القوائم، وروبوت الدردشة للعملاء). لا توجد إعدادات نموذج لكل صفحة. يُختار المزود والنموذج هنا فقط؛ إذا لم يُخزن مفتاح API، يُستخدم AI_API_KEY من ملف .env كنسخة احتياطية.',
                },
                components: {
                  afterInput: [{ path: '@/components/admin/AIStatusPanel#default' }],
                },
              },
              fields: [
                {
                  name: 'enabled',
                  type: 'checkbox',
                  defaultValue: true,
                  label: { en: 'AI Enabled', ar: 'الذكاء الاصطناعي مفعّل' },
                  access: { read: aiSecretRead, update: aiConfigWrite },
                },
                {
                  name: 'provider',
                  type: 'select',
                  defaultValue: 'google',
                  required: true,
                  label: { en: 'AI Provider', ar: 'مزود الذكاء الاصطناعي' },
                  options: [
                    { label: { en: 'Google (Gemini)', ar: 'Google (Gemini)' }, value: 'google' },
                    { label: { en: 'OpenAI', ar: 'OpenAI' }, value: 'openai' },
                    {
                      label: { en: 'Anthropic (Claude)', ar: 'Anthropic (Claude)' },
                      value: 'anthropic',
                    },
                    { label: { en: 'Mistral', ar: 'Mistral' }, value: 'mistral' },
                    { label: { en: 'OpenRouter', ar: 'OpenRouter' }, value: 'openrouter' },
                  ],
                  admin: {
                    description: {
                      en: 'Which AI service powers all AI features (content generation, translation, assistant, chatbot).',
                      ar: 'أي خدمة ذكاء اصطناعي تدعم كل ميزات الذكاء الاصطناعي (توليد المحتوى، الترجمة، المساعد، روبوت الدردشة).',
                    },
                  },
                  access: { read: aiSecretRead, update: aiConfigWrite },
                },
                {
                  name: 'model',
                  type: 'select',
                  label: { en: 'AI Model', ar: 'نموذج الذكاء الاصطناعي' },
                  required: false,
                  // Full per-provider catalog; filterOptions narrows it to the
                  // selected provider so the dropdown only shows valid models.
                  options: [
                    {
                      label: { en: '(automatic free default)', ar: '(افتراضي مجاني تلقائي)' },
                      value: '',
                    },
                    ...Object.entries(getAllModelsCatalog()).flatMap(([provider, models]) =>
                      models.map((m) => ({
                        label: `${m.label}${m.free ? ' · free' : ''}`,
                        value: m.value,
                      })),
                    ),
                  ],
                  filterOptions: ({ siblingData, data }) => {
                    const provider = ((siblingData as any)?.provider ||
                      (siblingData as any)?.ai?.provider ||
                      (data as any)?.ai?.provider) as AIProvider | undefined
                    if (!provider) {
                      return [
                        {
                          label: { en: '(automatic free default)', ar: '(افتراضي مجاني تلقائي)' },
                          value: '',
                        },
                      ]
                    }
                    const merged = getMergedModelsForProvider(provider)
                    return [
                      {
                        label: { en: '(automatic free default)', ar: '(افتراضي مجاني تلقائي)' },
                        value: '',
                      },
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
                    description: {
                      en: 'Select a multimodal model or leave as "(automatic free default)" to use the provider default. Custom models can be added to src/config/ai-models.json or fetched via /api/ai/models?refresh=true.',
                      ar: 'اختر نموذجاً متعدد الوسائط أو اتركه كـ "(افتراضي مجاني تلقائي)" لاستخدام النموذج الافتراضي للمزود. يمكن إضافة نماذج مخصصة في src/config/ai-models.json أو جلبها عبر /api/ai/models?refresh=true.',
                    },
                    width: '50%',
                  },
                  access: { read: aiSecretRead, update: aiConfigWrite },
                },
                {
                  name: 'aiApiKey',
                  type: 'text',
                  label: { en: 'Provider API Key', ar: 'مفتاح API للمزود' },
                  required: false,
                  access: { read: aiSecretRead, update: aiConfigWrite },
                  admin: {
                    condition: (data: any) => !!data?.ai?.provider,
                    components: {
                      Field: { path: '@/components/admin/AISecretField#default' },
                    },
                    description: {
                      en: 'The secret API key for the provider above. Stored encrypted at rest. If left empty, the .env file key (AI_API_KEY or <PROVIDER>_API_KEY) is used as backup. Never exposed to the browser, agents, or public APIs.',
                      ar: 'مفتاح API السري للمزود أعلاه. مخزن مشفراً في حالة السكون. إذا تُرك فارغاً، يُستخدم مفتاح ملف .env (AI_API_KEY أو <PROVIDER>_API_KEY) كنسخة احتياطية. لا يُعرض أبداً للمتصفح أو الوكلاء أو واجهات API العامة.',
                    },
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
