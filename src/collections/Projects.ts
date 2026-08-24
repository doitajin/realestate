import type { CollectionConfig } from 'payload'
import {
  assignedOrCommonRead,
  assignedOrCommonWrite,
  isAdminOrAgent,
  deleteSuperAdminOnly,
} from '@/access'
import {
  generateProjectSlug,
  setProjectReferenceAndDates,
  enforceProjectStatusTransition,
} from '@/hooks/project.hooks'

export const Projects: CollectionConfig = {
  slug: 'projects',
  admin: {
    useAsTitle: 'name',
    group: 'Listings',
    defaultColumns: ['name', 'developer', 'assignedAgent', 'location', 'status', 'completionStatus', 'startingPrice'],
  },
  access: {
    read: assignedOrCommonRead('assignedAgent'),
    create: isAdminOrAgent,
    update: assignedOrCommonWrite('assignedAgent'),
    delete: deleteSuperAdminOnly,
  },
  hooks: {
    beforeValidate: [generateProjectSlug],
    beforeChange: [
      ({ req, data }) => {
        if (req.user && !data.assignedAgent) data.assignedAgent = req.user.id
        return data
      },
      setProjectReferenceAndDates,
      enforceProjectStatusTransition,
    ],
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
              type: 'row',
              fields: [
                {
                  name: 'assignedAgent',
                  type: 'relationship',
                  relationTo: 'users',
                  label: 'Assigned Agent',
                  index: true,
                  filterOptions: { role: { equals: 'agent' } },
                  admin: { width: '50%', description: 'Agent who manages this project. Agents see only projects assigned to them (or unassigned "common" ones).' },
                },
                {
                  name: 'location',
                  type: 'relationship',
                  relationTo: 'locations',
                  required: true,
                  index: true,
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'projectType',
                  type: 'select',
                  options: [
                    { label: 'Residential Community', value: 'residential' },
                    { label: 'Commercial Complex', value: 'commercial' },
                    { label: 'Mixed-Use Development', value: 'mixed_use' },
                    { label: 'Resort & Hospitality', value: 'resort_hospitality' },
                  ],
                  defaultValue: 'residential',
                  admin: { width: '50%' },
                },
              ],
            },
            {
              name: 'shortDescription',
              type: 'textarea',
              localized: true,
            },
            {
              name: 'description',
              type: 'textarea',
              localized: true,
            },
          ],
        },

        // ---------- Tab 2: Pricing & Units ----------
        {
          label: 'Pricing & Units',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'startingPrice',
                  type: 'number',
                  min: 0,
                  index: true,
                  admin: { width: '50%', description: 'Minimum unit starting price in OMR' },
                },
                {
                  name: 'priceRangeMax',
                  type: 'number',
                  min: 0,
                  admin: { width: '50%', description: 'Maximum unit price' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'totalUnits',
                  type: 'number',
                  min: 0,
                  admin: { width: '50%' },
                },
                {
                  name: 'availableUnits',
                  type: 'number',
                  min: 0,
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'ownershipType',
                  type: 'select',
                  options: [
                    { label: 'Freehold (All Nationalities)', value: 'freehold' },
                    { label: 'GCC Nationals Only', value: 'gcc_only' },
                    { label: 'Omani Nationals Only', value: 'citizen_only' },
                    { label: 'Leasehold (Usufruct)', value: 'leasehold' },
                  ],
                  defaultValue: 'freehold',
                  admin: { width: '50%' },
                },
                {
                  name: 'currency',
                  type: 'select',
                  options: [{ label: 'OMR', value: 'OMR' }],
                  defaultValue: 'OMR',
                  admin: { width: '50%', readOnly: true },
                },
              ],
            },
          ],
        },

        // ---------- Tab 3: Timeline & Milestones ----------
        {
          label: 'Timeline & Status',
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
                  name: 'expectedCompletionDate',
                  type: 'text',
                  admin: { width: '50%', description: 'e.g. Q4 2026 or December 2026' },
                },
                {
                  name: 'constructionProgress',
                  type: 'number',
                  min: 0,
                  max: 100,
                  admin: { width: '50%', description: 'Completion percentage (0 to 100)' },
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
            {
              name: 'milestones',
              type: 'array',
              label: 'Custom Construction Milestones',
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'phase',
                      type: 'text',
                      admin: { width: '33%', description: 'e.g. Phase 1' },
                    },
                    {
                      name: 'title',
                      type: 'text',
                      required: true,
                      admin: { width: '33%', description: 'e.g. Structural Superstructure' },
                    },
                    {
                      name: 'status',
                      type: 'select',
                      options: [
                        { label: 'Completed', value: 'completed' },
                        { label: 'In Progress', value: 'in_progress' },
                        { label: 'Upcoming', value: 'upcoming' },
                      ],
                      defaultValue: 'upcoming',
                      admin: { width: '34%' },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'timeframe',
                      type: 'text',
                      admin: { width: '50%', description: 'e.g. Completed Q1 2025' },
                    },
                    {
                      name: 'description',
                      type: 'textarea',
                      admin: { width: '50%' },
                    },
                  ],
                },
              ],
            },
          ],
        },

        // ---------- Tab 4: Media & Documents ----------
        {
          label: 'Media & Assets',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'heroImage',
                  type: 'upload',
                  relationTo: 'media',
                  admin: { width: '50%' },
                },
                {
                  name: 'brochure',
                  type: 'upload',
                  relationTo: 'media',
                  admin: { width: '50%', description: 'Official PDF brochure for instant download' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'masterPlan',
                  type: 'upload',
                  relationTo: 'media',
                  admin: { width: '50%', description: 'Master site plan high-res image/document' },
                },
                {
                  name: 'virtualTourUrl',
                  type: 'text',
                  admin: { width: '50%', description: 'Matterport or 360 virtual tour URL' },
                },
              ],
            },
            {
              name: 'gallery',
              type: 'upload',
              relationTo: 'media',
              hasMany: true,
            },
          ],
        },

        // ---------- Tab 5: Floor Plans ----------
        {
          label: 'Floor Plans',
          fields: [
            {
              name: 'floorPlans',
              type: 'array',
              label: 'Unit Floor Plans',
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'title',
                      type: 'text',
                      required: true,
                      admin: { width: '50%', description: 'e.g. 2-Bedroom Luxury Suite (Type A)' },
                    },
                    {
                      name: 'planImage',
                      type: 'upload',
                      relationTo: 'media',
                      admin: { width: '50%' },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'bedrooms',
                      type: 'number',
                      min: 0,
                      admin: { width: '25%' },
                    },
                    {
                      name: 'bathrooms',
                      type: 'number',
                      min: 0,
                      admin: { width: '25%' },
                    },
                    {
                      name: 'builtUpArea',
                      type: 'number',
                      min: 0,
                      admin: { width: '25%', description: 'Area in sqm' },
                    },
                    {
                      name: 'startingPrice',
                      type: 'number',
                      min: 0,
                      admin: { width: '25%', description: 'Starting price in OMR' },
                    },
                  ],
                },
              ],
            },
          ],
        },

        // ---------- Tab 6: Amenities & Highlights ----------
        {
          label: 'Amenities & Features',
          fields: [
            {
              name: 'amenities',
              type: 'relationship',
              relationTo: 'amenities',
              hasMany: true,
              index: true,
            },
            {
              name: 'features',
              type: 'relationship',
              relationTo: 'features',
              hasMany: true,
              index: true,
            },
            {
              name: 'customHighlights',
              type: 'array',
              label: 'Custom Lifestyle Highlights',
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'title',
                      type: 'text',
                      required: true,
                      admin: { width: '40%' },
                    },
                    {
                      name: 'icon',
                      type: 'text',
                      admin: {
                        width: '20%',
                        description: 'Pick an icon from the picker',
                        components: {
                          Field: '@/components/admin/IconPicker#IconPicker',
                        },
                      },
                    },
                    {
                      name: 'description',
                      type: 'text',
                      admin: { width: '40%' },
                    },
                  ],
                },
              ],
            },
          ],
        },

        // ---------- Tab 7: Geo & Map ----------
        {
          label: 'Geo & Map',
          fields: [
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
                  name: 'mapZoom',
                  type: 'number',
                  defaultValue: 14,
                  min: 0,
                  max: 22,
                  admin: { width: '50%' },
                },
                {
                  name: 'addressLine',
                  type: 'text',
                  localized: true,
                  admin: { width: '50%' },
                },
              ],
            },
          ],
        },
      ],
    },
  ],
}
