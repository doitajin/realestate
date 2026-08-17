import type { CollectionConfig } from 'payload'
import { isPublic, createByAdmin, isAdmin, deleteSuperAdminOnly } from '@/access'

export const Developers: CollectionConfig = {
  slug: 'developers',
  admin: {
    useAsTitle: 'name',
    group: 'Master Data',
  },
  access: {
    read: isPublic,
    create: createByAdmin,
    update: isAdmin,
    delete: deleteSuperAdminOnly,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'slug',
      type: 'text',
      unique: true,
    },
    {
      name: 'logo',
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'website',
      type: 'text',
    },
    {
      name: 'description',
      type: 'textarea',
      localized: true,
    },
  ],
}
