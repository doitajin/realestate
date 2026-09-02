import type { GlobalConfig } from 'payload'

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
      label: { en: 'Default title', ar: 'العنوان الافتراضي' },
    },
    {
      name: 'defaultDescription',
      type: 'textarea',
      label: { en: 'Default description', ar: 'الوصف الافتراضي' },
    },
    {
      name: 'defaultOGImage',
      type: 'upload',
      relationTo: 'media',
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
