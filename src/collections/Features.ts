import type { CollectionConfig } from 'payload'
import { isPublic, permCreate, permUpdate, deleteSuperAdminOnly } from '@/access'
import { collections as labels } from '@/i18n'

export const Features: CollectionConfig = {
  slug: 'features',
  labels: { singular: { en: labels["features"].labels.singular.en, ar: labels["features"].labels.singular.ar }, plural: { en: labels["features"].labels.plural.en, ar: labels["features"].labels.plural.ar } },
  admin: {
    useAsTitle: 'name',
    group: labels['features'].group,
  },
  access: {
    read: isPublic,
    create: permCreate('features'),
    update: permUpdate('features'),
    delete: deleteSuperAdminOnly,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      localized: true,
      label: labels['features'].fields.name,
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      label: labels['features'].fields.slug,
    },
    {
      name: 'category',
      type: 'relationship',
      relationTo: 'feature-categories',
      index: true,
      label: labels['features'].fields.category,
    },
    {
      name: 'icon',
      type: 'text',
      label: labels['features'].fields.icon,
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
      label: labels['features'].fields.isActive,
    },
    {
      name: 'sortOrder',
      type: 'number',
      defaultValue: 0,
      label: labels['features'].fields.sortOrder,
    },
  ],
}
