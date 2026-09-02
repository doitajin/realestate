import type { CollectionConfig } from 'payload'
import { isPublic, permCreate, permUpdate, deleteSuperAdminOnly } from '@/access'
import { collections as labels } from '@/i18n'

export const PropertySubtypes: CollectionConfig = {
  slug: 'property-subtypes',
  labels: { singular: { en: labels["property-subtypes"].labels.singular.en, ar: labels["property-subtypes"].labels.singular.ar }, plural: { en: labels["property-subtypes"].labels.plural.en, ar: labels["property-subtypes"].labels.plural.ar } },
  admin: {
    useAsTitle: 'name',
    group: labels['property-subtypes'].group,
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
      label: labels['property-subtypes'].fields.name,
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      label: labels['property-subtypes'].fields.slug,
    },
    {
      name: 'parentType',
      type: 'relationship',
      relationTo: 'property-types',
      required: true,
      index: true,
      label: labels['property-subtypes'].fields.parentType,
    },
    {
      name: 'icon',
      type: 'text',
      label: labels['property-subtypes'].fields.icon,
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
      label: labels['property-subtypes'].fields.isActive,
    },
    {
      name: 'sortOrder',
      type: 'number',
      defaultValue: 0,
      label: labels['property-subtypes'].fields.sortOrder,
    },
  ],
}
