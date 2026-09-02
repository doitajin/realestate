import type { CollectionConfig } from 'payload'
import { isPublic, permCreate, permUpdate, deleteSuperAdminOnly } from '@/access'
import { collections as labels } from '@/i18n/payload/collection-labels'

export const AmenityCategories: CollectionConfig = {
  slug: 'amenity-categories',
  labels: labels['amenity-categories'].labels,
  admin: {
    useAsTitle: 'name',
    group: labels['amenity-categories'].group,
  },
  access: {
    read: isPublic,
    create: permCreate('amenity-categories'),
    update: permUpdate('amenity-categories'),
    delete: deleteSuperAdminOnly,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      localized: true,
      label: labels['amenity-categories'].fields.name,
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      label: labels['amenity-categories'].fields.slug,
    },
    {
      name: 'description',
      type: 'textarea',
      localized: true,
      label: labels['amenity-categories'].fields.description,
    },
    {
      name: 'isActive',
      type: 'checkbox',
      defaultValue: true,
      label: labels['amenity-categories'].fields.isActive,
    },
    {
      name: 'sortOrder',
      type: 'number',
      defaultValue: 0,
      label: labels['amenity-categories'].fields.sortOrder,
    },
  ],
}
