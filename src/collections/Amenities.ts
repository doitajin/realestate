import type { CollectionConfig } from 'payload'
import { isPublic, permCreate, permUpdate, deleteSuperAdminOnly } from '@/access'
import { collections as labels } from '@/i18n'

export const Amenities: CollectionConfig = {
  slug: 'amenities',
  labels: { singular: { en: labels["amenities"].labels.singular.en, ar: labels["amenities"].labels.singular.ar }, plural: { en: labels["amenities"].labels.plural.en, ar: labels["amenities"].labels.plural.ar } },
  admin: {
    useAsTitle: 'name',
    group: labels['amenities'].group,
  },
  access: {
    read: isPublic,
    create: permCreate('amenities'),
    update: permUpdate('amenities'),
    delete: deleteSuperAdminOnly,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      localized: true,
      label: labels['amenities'].fields.name,
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      label: labels['amenities'].fields.slug,
    },
    {
      name: 'category',
      type: 'relationship',
      relationTo: 'amenity-categories',
      index: true,
      label: labels['amenities'].fields.category,
    },
    {
      name: 'icon',
      type: 'text',
      label: labels['amenities'].fields.icon,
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
      label: labels['amenities'].fields.isActive,
    },
    {
      name: 'sortOrder',
      type: 'number',
      defaultValue: 0,
      label: labels['amenities'].fields.sortOrder,
    },
  ],
}
