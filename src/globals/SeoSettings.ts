import type { GlobalConfig } from 'payload'

export const SeoSettings: GlobalConfig = {
  slug: 'seo-settings',
  label: 'SEO Settings',
  admin: {
    group: 'System & Settings',
  },
  access: {
    read: () => true,
    update: ({ req: { user } }) => !!user && (user.role === 'admin' || user.role === 'super_admin'),
  },
  hooks: {
    afterChange: [
      () => {
        try {
          import('next/cache').then(({ revalidateTag }) => {
            revalidateTag('seo-settings')
          }).catch(() => {})
        } catch {}
        return undefined
      },
    ],
  },
  fields: [
    {
      name: 'defaultTitle',
      type: 'text',
    },
    {
      name: 'defaultDescription',
      type: 'textarea',
    },
    {
      name: 'defaultOGImage',
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'robots',
      type: 'text',
      defaultValue: 'index, follow',
    },
  ],
}
