import type { CollectionConfig } from 'payload'
import { isPublic, permCreate, permUpdate, deleteSuperAdminOnly } from '@/access'
import { collections as labels } from '@/i18n/payload/collection-labels'

export const Utilities: CollectionConfig = {
  slug: 'utilities',
  labels: labels['utilities'].labels,
  admin: {
    useAsTitle: 'name',
    group: labels['utilities'].group,
  },
  access: {
    read: isPublic,
    create: permCreate('utilities'),
    update: permUpdate('utilities'),
    delete: deleteSuperAdminOnly,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      localized: true,
      label: labels['utilities'].fields.name,
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      label: labels['utilities'].fields.slug,
    },
    {
      name: 'icon',
      type: 'text',
      label: labels['utilities'].fields.icon,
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
      label: labels['utilities'].fields.isActive,
    },
    {
      name: 'sortOrder',
      type: 'number',
      defaultValue: 0,
      label: labels['utilities'].fields.sortOrder,
    },
  ],
}
