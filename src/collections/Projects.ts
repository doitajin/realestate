import type { CollectionConfig } from 'payload'
import { isPublic, permCreate, permUpdate, deleteSuperAdminOnly } from '@/access'
import {
  generateProjectSlug,
  setProjectReferenceAndDates,
  enforceProjectStatusTransition,
} from '@/hooks/project.hooks'

export const Projects: CollectionConfig = {
  slug: 'projects',
  admin: {
    useAsTitle: 'name',
    group: 'Inventory',
    defaultColumns: ['name', 'developer', 'location', 'status', 'completionStatus'],
  },
  access: {
    read: isPublic,
    create: permCreate('projects'),
    update: permUpdate('projects'),
    delete: deleteSuperAdminOnly,
  },
  hooks: {
    beforeValidate: [generateProjectSlug],
    beforeChange: [setProjectReferenceAndDates, enforceProjectStatusTransition],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        // ---------- Tab 1: Details ----------
        {
          label: 'Details',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'name',
                  type: 'text',
                  required: true,
                  localized: true,
                  admin: { width: '50%' },
                },
                {
                  name: 'slug',
                  type: 'text',
                  required: true,
                  unique: true,
                  index: true,
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'reference',
                  type: 'text',
                  unique: true,
                  admin: { readOnly: true, width: '50%' },
                },
                {
                  name: 'developer',
                  type: 'relationship',
                  relationTo: 'developers',
                  index: true,
                  admin: { width: '50%' },
                },
              ],
            },
            {
              name: 'location',
              type: 'relationship',
              relationTo: 'locations',
              required: true,
              index: true,
            },
            {
              name: 'description',
              type: 'textarea',
              localized: true,
            },
          ],
        },

        // ---------- Tab 2: Status & Geo ----------
        {
          label: 'Status & Geo',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'status',
                  type: 'select',
                  options: [
                    { label: 'Draft', value: 'draft' },
                    { label: 'Planning', value: 'planning' },
                    { label: 'Active', value: 'active' },
                    { label: 'Completed', value: 'completed' },
                    { label: 'Archived', value: 'archived' },
                  ],
                  defaultValue: 'active',
                  required: true,
                  index: true,
                  admin: { width: '50%' },
                },
                {
                  name: 'completionStatus',
                  type: 'select',
                  options: [
                    { label: 'Ready for Handover', value: 'ready' },
                    { label: 'Under Construction', value: 'under_construction' },
                    { label: 'Off Plan Launch', value: 'off_plan' },
                  ],
                  defaultValue: 'under_construction',
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'latitude',
                  type: 'number',
                  min: -90,
                  max: 90,
                  admin: { width: '50%' },
                },
                {
                  name: 'longitude',
                  type: 'number',
                  min: -180,
                  max: 180,
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'featured',
                  type: 'checkbox',
                  defaultValue: false,
                  admin: { width: '50%' },
                },
                {
                  name: 'publishedAt',
                  type: 'date',
                  admin: { readOnly: true, width: '50%' },
                },
              ],
            },
          ],
        },

        // ---------- Tab 3: Media ----------
        {
          label: 'Media',
          fields: [
            {
              name: 'heroImage',
              type: 'upload',
              relationTo: 'media',
            },
            {
              name: 'gallery',
              type: 'upload',
              relationTo: 'media',
              hasMany: true,
            },
          ],
        },
      ],
    },
  ],
}
