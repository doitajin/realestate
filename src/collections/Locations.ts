import type { CollectionConfig } from 'payload'
import { isPublic, permCreate, permUpdate, deleteSuperAdminOnly } from '@/access'

export const Locations: CollectionConfig = {
  slug: 'locations',
  admin: {
    useAsTitle: 'name',
    group: 'Catalog & Taxonomies',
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
          label: 'Details',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'name', type: 'text', required: true, localized: true, admin: { width: '50%' } },
                { name: 'slug', type: 'text', required: true, unique: true, index: true, admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'type', type: 'select',
                  options: [
                    { label: 'Governorate', value: 'governorate' },
                    { label: 'Wilayat', value: 'wilayat' },
                    { label: 'City', value: 'city' },
                    { label: 'Area', value: 'area' },
                    { label: 'Neighborhood', value: 'neighborhood' },
                    { label: 'Landmark', value: 'landmark' },
                  ],
                  required: true,
                  index: true,
                  admin: { width: '50%' } },
                { name: 'parent', type: 'relationship', relationTo: 'locations', index: true, admin: { width: '50%' } },
              ],
            },
            { name: 'code', type: 'text' },
          ],
        },
        {
          label: 'Geo & Display',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'latitude', type: 'number', admin: { width: '50%' } },
                { name: 'longitude', type: 'number', admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'isActive', type: 'checkbox', defaultValue: true, admin: { width: '50%' } },
                { name: 'sortOrder', type: 'number', defaultValue: 0, admin: { width: '50%' } },
              ],
            },
            { name: 'description', type: 'textarea', localized: true },
            { name: 'image', type: 'upload', relationTo: 'media' },
          ],
        },
      ],
    },
  ],
}
