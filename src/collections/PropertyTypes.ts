import type { CollectionConfig } from 'payload'
import { isPublic, permCreate, permUpdate, deleteSuperAdminOnly } from '@/access'
import { collections as labels } from '@/i18n'

export const PropertyTypes: CollectionConfig = {
  slug: 'property-types',
  labels: { singular: { en: labels["property-types"].labels.singular.en, ar: labels["property-types"].labels.singular.ar }, plural: { en: labels["property-types"].labels.plural.en, ar: labels["property-types"].labels.plural.ar } },
  admin: {
    useAsTitle: 'name',
    group: labels['property-types'].group,
  },
  access: {
    read: isPublic,
    create: permCreate('property-types'),
    update: permUpdate('property-types'),
    delete: deleteSuperAdminOnly,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      localized: true,
      label: labels['property-types'].fields.name,
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      label: labels['property-types'].fields.slug,
    },
    {
      name: 'category',
      type: 'select',
      label: labels['property-types'].fields.category,
      options: [
        { label: labels['property-types'].options['category']['residential'], value: 'residential' },
        { label: labels['property-types'].options['category']['commercial'], value: 'commercial' },
        { label: labels['property-types'].options['category']['land'], value: 'land' },
      ],
    },
    {
      name: 'icon',
      type: 'text',
      label: labels['property-types'].fields.icon,
      admin: {
        components: {
          Field: '@/components/admin/IconPicker#IconPicker',
        },
      },
    },
    {
      name: 'description',
      type: 'textarea',
      localized: true,
      label: labels['property-types'].fields.description,
    },
    {
      name: 'enabled',
      type: 'checkbox',
      defaultValue: true,
      label: labels['property-types'].fields.enabled,
    },
    {
      name: 'sortOrder',
      type: 'number',
      defaultValue: 0,
      label: labels['property-types'].fields.sortOrder,
    },
  ],
}
