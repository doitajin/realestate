import type { CollectionConfig } from 'payload'
import { isPublic, createByAdmin, isAdmin, deleteSuperAdminOnly } from '@/access'

export const Amenities: CollectionConfig = {
  slug: 'amenities',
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
      localized: true,
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
    },
    {
      name: 'category',
      type: 'text',
    },
    {
      name: 'icon',
      type: 'text',
    },
    {
      name: 'isActive',
      type: 'checkbox',
      defaultValue: true,
    },
    {
      name: 'sortOrder',
      type: 'number',
      defaultValue: 0,
    },
  ],
}
