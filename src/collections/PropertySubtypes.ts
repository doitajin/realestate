import type { CollectionConfig } from 'payload'
import { isPublic, permCreate, permUpdate, deleteSuperAdminOnly } from '@/access'

export const PropertySubtypes: CollectionConfig = {
  slug: 'property-subtypes',
  admin: {
    useAsTitle: 'name',
    group: 'Catalog & Taxonomies',
  },
  access: {
    read: isPublic,
    create: permCreate('property-subtypes'),
    update: permUpdate('property-subtypes'),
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
      name: 'parentType',
      type: 'relationship',
      relationTo: 'property-types',
      required: true,
      index: true,
    },
    {
      name: 'icon',
      type: 'text',
      admin: {
        components: {
          Field: '@/components/admin/IconPicker#IconPicker',
        },
      },
    },
    {
      name: 'isActive',
      type: 'checkbox',
      defaultValue: true,
      index: true,
    },
    {
      name: 'sortOrder',
      type: 'number',
      defaultValue: 0,
    },
  ],
}
