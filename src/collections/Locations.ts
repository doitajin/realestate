import type { CollectionConfig } from 'payload'
import { isPublic, permCreate, permUpdate, deleteSuperAdminOnly } from '@/access'

export const Locations: CollectionConfig = {
  slug: 'locations',
  admin: {
    useAsTitle: 'name',
    group: 'Master Data',
  },
  access: {
    read: isPublic,
    create: permCreate('locations'),
    update: permUpdate('locations'),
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
      index: true,
    },
    {
      name: 'type',
      type: 'select',
      options: [
        { label: 'Governorate', value: 'governorate' },
        { label: 'Wilayat', value: 'wilayat' },
        { label: 'City', value: 'city' },
        { label: 'Area', value: 'area' },
        { label: 'Neighborhood', value: 'neighborhood' },
        { label: 'Landmark', value: 'landmark' },
      ],
      required: true,
      index: true,
    },
    {
      name: 'parent',
      type: 'relationship',
      relationTo: 'locations',
      index: true,
    },
    {
      name: 'code',
      type: 'text',
    },
    {
      name: 'latitude',
      type: 'number',
    },
    {
      name: 'longitude',
      type: 'number',
    },
    {
      name: 'description',
      type: 'textarea',
      localized: true,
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
