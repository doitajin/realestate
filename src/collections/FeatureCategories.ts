import type { CollectionConfig } from 'payload'
import { isPublic, permCreate, permUpdate, deleteSuperAdminOnly } from '@/access'
import { collections as labels } from '@/i18n/payload/collection-labels'

export const FeatureCategories: CollectionConfig = {
  slug: 'feature-categories',
  labels: labels['feature-categories'].labels,
  admin: {
    useAsTitle: 'name',
    group: labels['feature-categories'].group,
  },
  access: {
    read: isPublic,
    create: permCreate('feature-categories'),
    update: permUpdate('feature-categories'),
    delete: deleteSuperAdminOnly,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      localized: true,
      label: labels['feature-categories'].fields.name,
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      label: labels['feature-categories'].fields.slug,
    },
    {
      name: 'description',
      type: 'textarea',
      localized: true,
      label: labels['feature-categories'].fields.description,
    },
    {
      name: 'isActive',
      type: 'checkbox',
      defaultValue: true,
      label: labels['feature-categories'].fields.isActive,
    },
    {
      name: 'sortOrder',
      type: 'number',
      defaultValue: 0,
      label: labels['feature-categories'].fields.sortOrder,
    },
  ],
}
