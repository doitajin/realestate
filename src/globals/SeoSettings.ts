import type { GlobalConfig } from 'payload'
import { imageOnlyFilterOptions, validateImageOnly } from '@/lib/uploadConstraints'

export const SeoSettings: GlobalConfig = {
  slug: 'seo-settings',
  label: { en: 'SEO Settings', ar: 'إعدادات تحسين محركات البحث' },
  admin: {
    group: { en: 'System & Settings', ar: 'النظام والإعدادات' },
  },
  access: {
    read: () => true,
    update: ({ req: { user } }) => !!user && (user.role === 'admin' || user.role === 'super_admin'),
  },
  fields: [
    {
      name: 'defaultTitle',
      type: 'text',
      localized: true,
      label: { en: 'Default title', ar: 'العنوان الافتراضي' },
    },
    {
      name: 'defaultDescription',
      type: 'textarea',
      localized: true,
      label: { en: 'Default description', ar: 'الوصف الافتراضي' },
    },
    {
      name: 'defaultOGImage',
      type: 'upload',
      relationTo: 'media',
      filterOptions: imageOnlyFilterOptions,
      validate: validateImageOnly,
      admin: {
        description: {
          en: 'Default image for social media sharing (Facebook, Twitter, WhatsApp). Recommended: 1200x630px JPG, PNG, or WebP. PDFs are not supported.',
          ar: 'الصورة الافتراضية للمشاركة على منصات التواصل (فيسبوك، تويتر، واتساب). يفضل أبعاد 1200x630 بكسل بصيغة JPG أو PNG أو WebP. ملفات PDF غير مدعومة.',
        },
      },
      label: { en: 'Default social share image', ar: 'صورة المشاركة الاجتماعية الافتراضية' },
    },
    {
      name: 'robots',
      type: 'text',
      defaultValue: 'index, follow',
      label: { en: 'Robots directive', ar: 'توجيه الروبوتات' },
    },
  ],
}
