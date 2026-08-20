import type { CollectionConfig } from 'payload'
import { isPublic, permCreate, permUpdate, deleteSuperAdminOnly } from '@/access'

export const Projects: CollectionConfig = {
  slug: 'projects',
  admin: {
    useAsTitle: 'name',
    group: 'Inventory',
  },
  access: {
    read: isPublic,
    create: permCreate('projects'),
    update: permUpdate('projects'),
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
                { name: 'reference', type: 'text', unique: true, admin: { readOnly: true, width: '50%' } },
                { name: 'developer', type: 'relationship', relationTo: 'developers', admin: { width: '50%' } },
              ],
            },
            { name: 'location', type: 'relationship', relationTo: 'locations', required: true, index: true },
          ],
        },
        {
          label: 'Status & Geo',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'status', type: 'select',
                  options: [
                    { label: 'Draft', value: 'draft' },
                    { label: 'Active', value: 'active' },
                    { label: 'Completed', value: 'completed' },
                    { label: 'Archived', value: 'archived' },
                  ],
                  defaultValue: 'active',
                  required: true,
                  index: true,
                  admin: { width: '50%' } },
                { name: 'completionStatus', type: 'select',
                  options: [
                    { label: 'Ready', value: 'ready' },
                    { label: 'Under Construction', value: 'under_construction' },
                    { label: 'Off Plan', value: 'off_plan' },
                  ],
                  admin: { width: '50%' } },
              ],
            },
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
                { name: 'featured', type: 'checkbox', defaultValue: false, admin: { width: '50%' } },
                { name: 'publishedAt', type: 'date', admin: { readOnly: true, width: '50%' } },
              ],
            },
          ],
        },
        {
          label: 'Media',
          fields: [
            { name: 'description', type: 'textarea', localized: true },
            { name: 'heroImage', type: 'upload', relationTo: 'media' },
            { name: 'gallery', type: 'upload', relationTo: 'media', hasMany: true },
          ],
        },
      ],
    },
  ],
}
