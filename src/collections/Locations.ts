import type { CollectionConfig } from 'payload'
import { isPublic, permCreate, permUpdate, deleteSuperAdminOnly } from '@/access'
import { collections as labels } from '@/i18n'
import { imageOnlyFilterOptions, validateImageOnly } from '@/lib/uploadConstraints'

export const Locations: CollectionConfig = {
  slug: 'locations',
  labels: { singular: { en: labels["locations"].labels.singular.en, ar: labels["locations"].labels.singular.ar }, plural: { en: labels["locations"].labels.plural.en, ar: labels["locations"].labels.plural.ar } },
  admin: {
    useAsTitle: 'name',
    group: labels['locations'].group,
  },
  access: {
    read: isPublic,
    create: permCreate('locations'),
    update: permUpdate('locations'),
    delete: deleteSuperAdminOnly,
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: { en: 'Details', ar: 'التفاصيل' },
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'name', type: 'text', required: true, localized: true, admin: { width: '50%' }, label: labels['locations'].fields.name },
                { name: 'slug', type: 'text', required: true, unique: true, index: true, admin: { width: '50%' }, label: labels['locations'].fields.slug },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'type', type: 'select',
                  label: labels['locations'].fields.type,
                  options: [
                    { label: { en: 'Governorate', ar: 'محافظة' }, value: 'governorate' },
                    { label: { en: 'Wilayat', ar: 'ولاية' }, value: 'wilayat' },
                    { label: { en: 'City', ar: 'مدينة' }, value: 'city' },
                    { label: { en: 'Area', ar: 'منطقة' }, value: 'area' },
                    { label: { en: 'Neighborhood', ar: 'حي' }, value: 'neighborhood' },
                    { label: { en: 'Landmark', ar: 'معلم' }, value: 'landmark' },
                  ],
                  required: true,
                  index: true,
                  admin: { width: '50%' } },
                { name: 'parent', type: 'relationship', relationTo: 'locations', index: true, admin: { width: '50%' }, label: labels['locations'].fields.parent },
              ],
            },
            { name: 'code', type: 'text', label: labels['locations'].fields.code },
          ],
        },
        {
          label: { en: 'Geo & Display', ar: 'الجغرافيا والعرض' },
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'latitude', type: 'number', admin: { width: '50%' }, label: labels['locations'].fields.latitude },
                { name: 'longitude', type: 'number', admin: { width: '50%' }, label: labels['locations'].fields.longitude },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'isActive', type: 'checkbox', defaultValue: true, admin: { width: '50%' }, label: labels['locations'].fields.isActive },
                { name: 'sortOrder', type: 'number', defaultValue: 0, admin: { width: '50%' }, label: labels['locations'].fields.sortOrder },
              ],
            },
            { name: 'description', type: 'textarea', localized: true, label: labels['locations'].fields.description },
            { name: 'image', type: 'upload', relationTo: 'media', filterOptions: imageOnlyFilterOptions, validate: validateImageOnly, label: labels['locations'].fields.image },
          ],
        },
      ],
    },
  ],
}
