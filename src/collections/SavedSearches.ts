import type { CollectionConfig } from 'payload'

const ownOrAdmin = ({ req: { user } }: any) => {
  if (!user) return false
  if (user.role === 'super_admin' || user.role === 'admin') return true
  return { customer: { equals: user.id } }
}

export const SavedSearches: CollectionConfig = {
  slug: 'saved-searches',
  admin: {
    useAsTitle: 'name',
    group: 'Customer Engagement',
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
          label: 'Search',
          fields: [
            { name: 'customer', type: 'relationship', relationTo: 'users', required: true, admin: { readOnly: true }, index: true },
            {
              type: 'row',
              fields: [
                { name: 'name', type: 'text', required: true, admin: { width: '50%' } },
                { name: 'purpose', type: 'select',
                  options: [
                    { label: 'Sale', value: 'sale' },
                    { label: 'Rent', value: 'rent' },
                  ],
                  admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'propertyType', type: 'text', admin: { width: '50%' } },
                { name: 'location', type: 'text', admin: { width: '50%' } },
              ],
            },
          ],
        },
        {
          label: 'Criteria',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'minPrice', type: 'number', min: 0, admin: { width: '50%' } },
                { name: 'maxPrice', type: 'number', min: 0, admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'bedrooms', type: 'number', min: 0, admin: { width: '50%' } },
                { name: 'bathrooms', type: 'number', min: 0, admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'minArea', type: 'number', min: 0, admin: { width: '50%' } },
                { name: 'furnishing', type: 'select',
                  options: [
                    { label: 'Unfurnished', value: 'unfurnished' },
                    { label: 'Semi Furnished', value: 'semi_furnished' },
                    { label: 'Fully Furnished', value: 'fully_furnished' },
                  ],
                  admin: { width: '50%' } },
              ],
            },
          ],
        },
        {
          label: 'Alerts',
          fields: [
            { name: 'alertsEnabled', type: 'checkbox', defaultValue: false },
          ],
        },
      ],
    },
  ],
}
