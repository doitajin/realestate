import type { CollectionConfig } from 'payload'
import {
  agentOwnedRead,
  agentOwnedWrite,
  isAdminOrAgent,
  deleteSuperAdminOnly,
} from '@/access'
import {
  generateProjectSlug,
  setProjectReferenceAndDates,
  enforceProjectStatusTransition,
} from '@/hooks/project.hooks'
import { revalidateProjectCaches } from '@/hooks/entityCaches.hooks'
import { ratingSummaryField } from '@/lib/reviewFields'
import { REVIEW_CRITERIA } from '@/lib/reviewShared'
import { collections as labels } from '@/i18n'
import {
  imageOnlyFilterOptions,
  validateImageOnly,
  imageOrPdfFilterOptions,
  validateImageOrPdf,
} from '@/lib/uploadConstraints'

export const Projects: CollectionConfig = {
  slug: 'projects',
  labels: { singular: { en: labels["projects"].labels.singular.en, ar: labels["projects"].labels.singular.ar }, plural: { en: labels["projects"].labels.plural.en, ar: labels["projects"].labels.plural.ar } },
  admin: {
    useAsTitle: 'name',
    group: labels['projects'].group,
    defaultColumns: ['name', 'developer', 'assignedAgent', 'location', 'status', 'completionStatus', 'startingPrice'],
    components: {
      afterList: [
        {
          path: '@/components/admin/CollectionStatusChart#CollectionStatusChart',
          clientProps: { fieldName: 'status' },
        },
      ],
    },
  },
  access: {
    read: agentOwnedRead('assignedAgent'),
    create: isAdminOrAgent,
    update: agentOwnedWrite('assignedAgent'),
    delete: deleteSuperAdminOnly,
  },
  hooks: {
    beforeValidate: [generateProjectSlug],
    beforeChange: [
      ({ req, data, operation }) => {
        if (operation === 'create' && req.user && data.assignedAgent === undefined) {
          data.assignedAgent = req.user.id
        }
        return data
      },
      setProjectReferenceAndDates,
      enforceProjectStatusTransition,
    ],
    afterChange: [revalidateProjectCaches],
    afterDelete: [revalidateProjectCaches],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        // ---------- Tab 1: Details ----------
        {
          label: labels['projects'].tabs.projectInfo,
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
                  // Localized for Arabic URLs; see propertyListingTab.ts for
                  // why `required` is intentionally omitted.
                  name: 'slug',
                  type: 'text',
                  localized: true,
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
                  label: labels['projects'].fields['assignedAgent'],
                  index: true,
                  filterOptions: { role: { equals: 'agent' } },
                  admin: { width: '50%', description: labels['projects'].descriptions['assignedAgent'] },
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
                    { label: labels['projects'].options['projectType']['residential'], value: 'residential' },
                    { label: labels['projects'].options['projectType']['commercial'], value: 'commercial' },
                    { label: labels['projects'].options['projectType']['mixed_use'], value: 'mixed_use' },
                    { label: labels['projects'].options['projectType']['resort_hospitality'], value: 'resort_hospitality' },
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
          label: labels['projects'].tabs.priceUnits,
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'startingPrice',
                  type: 'number',
                  min: 0,
                  index: true,
                  admin: { width: '50%', description: labels['projects'].descriptions['startingPrice'] },
                },
                {
                  name: 'priceRangeMax',
                  type: 'number',
                  min: 0,
                  admin: { width: '50%', description: labels['projects'].descriptions['priceRangeMax'] },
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
                    { label: labels['projects'].options['ownershipType']['freehold'], value: 'freehold' },
                    { label: labels['projects'].options['ownershipType']['gcc_only'], value: 'gcc_only' },
                    { label: labels['projects'].options['ownershipType']['citizen_only'], value: 'citizen_only' },
                    { label: labels['projects'].options['ownershipType']['leasehold'], value: 'leasehold' },
                  ],
                  defaultValue: 'freehold',
                  admin: { width: '50%' },
                },
              ],
            },
          ],
        },

        // ---------- Tab 3: Timeline & Milestones ----------
        {
          label: labels['projects'].tabs.milestones,
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'status',
                  type: 'select',
                  options: [
                    { label: labels['projects'].options['status']['draft'], value: 'draft' },
                    { label: labels['projects'].options['status']['planning'], value: 'planning' },
                    { label: labels['projects'].options['status']['active'], value: 'active' },
                    { label: labels['projects'].options['status']['completed'], value: 'completed' },
                    { label: labels['projects'].options['status']['archived'], value: 'archived' },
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
                    { label: labels['projects'].options['completionStatus']['ready'], value: 'ready' },
                    { label: labels['projects'].options['completionStatus']['under_construction'], value: 'under_construction' },
                    { label: labels['projects'].options['completionStatus']['off_plan'], value: 'off_plan' },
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
                  admin: { width: '50%', description: labels['projects'].descriptions['expectedCompletionDate'] },
                },
                {
                  name: 'constructionProgress',
                  type: 'number',
                  min: 0,
                  max: 100,
                  admin: { width: '50%', description: labels['projects'].descriptions['constructionProgress'] },
                },
              ],
            },
            {
              // Royal Decree 79/2025: off-plan projects must be sold through a
              // registered escrow account. Stored admin-only and rendered on the
              // public project page for off-plan units.
              type: 'row',
              fields: [
                {
                  name: 'escrowBank',
                  type: 'text',
                  admin: { width: '33.333%', condition: (data: any) => data?.completionStatus === 'off_plan' },
                  access: { read: ({ req: { user } }) => Boolean(user) },
                  label: labels['projects'].fields['escrowBank'],
                },
                {
                  name: 'escrowAccountNumber',
                  type: 'text',
                  admin: {
                    width: '33.333%',
                    condition: (data: any) => data?.completionStatus === 'off_plan',
                    description:
                      labels['projects'].descriptions[
                        'escrowAccountNumber.required-for-off-plan-projects-under'
                      ],
                  },
                  access: { read: ({ req: { user } }) => Boolean(user) },
                  label: labels['projects'].fields['escrowAccountNumber'],
                },
                {
                  name: 'mohupRegistrationNumber',
                  type: 'text',
                  admin: { width: '33.333%', condition: (data: any) => data?.completionStatus === 'off_plan' },
                  label: labels['projects'].fields['mohupRegistrationNumber'],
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
              label: labels['projects'].tabs.customConstructionMilestones,
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'phase',
                      type: 'text',
                      localized: true,
                      admin: { width: '33%', description: labels['projects'].descriptions['milestones.phase'] },
                    },
                    {
                      name: 'title',
                      type: 'text',
                      required: true,
                      localized: true,
                      admin: { width: '33%', description: labels['projects'].descriptions['milestones.title'] },
                    },
                    {
                      name: 'status',
                      type: 'select',
                      options: [
                        { label: labels['projects'].options['milestones.status']['completed'], value: 'completed' },
                        { label: labels['projects'].options['milestones.status']['in_progress'], value: 'in_progress' },
                        { label: labels['projects'].options['milestones.status']['upcoming'], value: 'upcoming' },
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
                      localized: true,
                      admin: { width: '50%', description: labels['projects'].descriptions['milestones.timeframe'] },
                    },
                    {
                      name: 'description',
                      type: 'textarea',
                      localized: true,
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
          label: labels['projects'].tabs.mediaAssets,
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'heroImage',
                  type: 'upload',
                  relationTo: 'media',
                  filterOptions: imageOnlyFilterOptions,
                  validate: validateImageOnly,
                  admin: { width: '50%' },
                },
                {
                  name: 'brochure',
                  type: 'upload',
                  relationTo: 'media',
                  filterOptions: imageOrPdfFilterOptions,
                  validate: validateImageOrPdf,
                  admin: { width: '50%', description: labels['projects'].descriptions['brochure'] },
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
                  filterOptions: imageOrPdfFilterOptions,
                  validate: validateImageOrPdf,
                  admin: { width: '50%', description: labels['projects'].descriptions['masterPlan'] },
                },
                {
                  name: 'virtualTourUrl',
                  type: 'text',
                  admin: { width: '50%', description: labels['projects'].descriptions['virtualTourUrl'] },
                },
              ],
            },
            {
              name: 'gallery',
              type: 'upload',
              relationTo: 'media',
              hasMany: true,
              filterOptions: imageOnlyFilterOptions,
              validate: validateImageOnly,
            },
          ],
        },

        // ---------- Tab 5: Floor Plans ----------
        {
          label: labels['projects'].tabs.unitsFloorPlans,
          fields: [
            {
              name: 'floorPlans',
              type: 'array',
              label: labels['projects'].tabs.unitFloorPlans,
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'title',
                      type: 'text',
                      required: true,
                      localized: true,
                      admin: { width: '50%', description: labels['projects'].descriptions['floorPlans.title'] },
                    },
                    {
                      name: 'planImage',
                      type: 'upload',
                      relationTo: 'media',
                      filterOptions: imageOrPdfFilterOptions,
                      validate: validateImageOrPdf,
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
                      admin: { width: '25%', description: labels['projects'].descriptions['floorPlans.builtUpArea'] },
                    },
                    {
                      name: 'startingPrice',
                      type: 'number',
                      min: 0,
                      admin: { width: '25%', description: labels['projects'].descriptions['floorPlans.startingPrice'] },
                    },
                  ],
                },
              ],
            },
          ],
        },

        // ---------- Tab 6: Amenities & Highlights ----------
        {
          label: labels['projects'].tabs.amenitiesFeatures,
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
              label: labels['projects'].tabs.customLifestyleHighlights,
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'title',
                      type: 'text',
                      required: true,
                      localized: true,
                      admin: { width: '40%' },
                    },
                    {
                      name: 'icon',
                      type: 'text',
                      admin: {
                        width: '20%',
                        description: labels['projects'].descriptions['customHighlights.icon'],
                        components: {
                          Field: '@/components/admin/IconPicker#IconPicker',
                        },
                      },
                    },
                    {
                      name: 'description',
                      type: 'text',
                      localized: true,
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
          label: labels['projects'].tabs.locationMap,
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

        // ---------- Tab 8: Ratings & Reviews ----------
        {
          label: labels['projects'].tabs.ratingsReviews,
          fields: [ratingSummaryField('projects', REVIEW_CRITERIA.project)],
        },
      ],
    },
  ],
}
