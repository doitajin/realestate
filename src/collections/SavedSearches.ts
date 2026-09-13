import type { CollectionConfig } from 'payload'
import { collections as labels } from '@/i18n'

const ownOrAdmin = ({ req: { user } }: any) => {
  if (!user) return false
  if (user.role === 'super_admin' || user.role === 'admin') return true
  return { customer: { equals: user.id } }
}

export const SavedSearches: CollectionConfig = {
  slug: 'saved-searches',
  labels: { singular: { en: labels["saved-searches"].labels.singular.en, ar: labels["saved-searches"].labels.singular.ar }, plural: { en: labels["saved-searches"].labels.plural.en, ar: labels["saved-searches"].labels.plural.ar } },
  admin: {
    useAsTitle: 'name',
    group: labels['saved-searches'].group,
    defaultColumns: ['name', 'location', 'purpose', 'maxPrice', 'alertsEnabled'],
  },
  access: {
    read: ownOrAdmin,
    create: ({ req: { user } }) =>
      !!user && (user.role === 'customer' || user.role === 'super_admin' || user.role === 'admin'),
    update: ownOrAdmin,
    delete: ownOrAdmin,
  },
  hooks: {
    beforeChange: [
      ({ req, data }) => {
        if (req.user && !data.customer) data.customer = req.user.id
        return data
      },
    ],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: labels['saved-searches'].tabs.search,
          fields: [
            { name: 'customer', type: 'relationship', relationTo: 'users', required: true, admin: { readOnly: true }, index: true, label: labels['saved-searches'].fields.customer },
            {
              type: 'row',
              fields: [
                { name: 'name', type: 'text', required: true, localized: true, admin: { width: "50%" }, label: labels['saved-searches'].fields.name },
                { name: 'purpose', type: 'select',
                  label: labels['saved-searches'].fields.purpose,
                  options: [
                    { label: labels['saved-searches'].options['purpose']['sale'], value: 'sale' },
                    { label: labels['saved-searches'].options['purpose']['rent'], value: 'rent' },
                  ],
                  admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'propertyType', type: 'text', localized: true, admin: { width: "50%" }, label: labels['saved-searches'].fields.propertyType },
                { name: 'location', type: 'text', localized: true, admin: { width: "50%" }, label: labels['saved-searches'].fields.location },
              ],
            },
          ],
        },
        {
          label: labels['saved-searches'].tabs.criteria,
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'minPrice', type: 'number', min: 0, admin: { width: '50%' }, label: labels['saved-searches'].fields.minPrice },
                { name: 'maxPrice', type: 'number', min: 0, admin: { width: '50%' }, label: labels['saved-searches'].fields.maxPrice },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'bedrooms', type: 'number', min: 0, admin: { width: '50%' }, label: labels['saved-searches'].fields.bedrooms },
                { name: 'bathrooms', type: 'number', min: 0, admin: { width: '50%' }, label: labels['saved-searches'].fields.bathrooms },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'minArea', type: 'number', min: 0, admin: { width: '50%' }, label: labels['saved-searches'].fields.minArea },
                { name: 'furnishing', type: 'select',
                  label: labels['saved-searches'].fields.furnishing,
                  options: [
                    { label: labels['saved-searches'].options['furnishing']['unfurnished'], value: 'unfurnished' },
                    { label: labels['saved-searches'].options['furnishing']['semi_furnished'], value: 'semi_furnished' },
                    { label: labels['saved-searches'].options['furnishing']['fully_furnished'], value: 'fully_furnished' },
                  ],
                  admin: { width: '50%' } },
              ],
            },
          ],
        },
        {
          label: labels['saved-searches'].tabs.alerts,
          fields: [
            { name: 'alertsEnabled', type: 'checkbox', defaultValue: false, label: labels['saved-searches'].fields.alertsEnabled },
          ],
        },
      ],
    },
  ],
}



