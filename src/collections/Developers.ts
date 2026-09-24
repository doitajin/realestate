import type { CollectionConfig } from 'payload'
import {
  agentOwnedRead,
  agentOwnedWrite,
  isAdminOrAgent,
  deleteSuperAdminOnly,
} from '@/access'
import { collections as labels } from '@/i18n'
import { imageOnlyFilterOptions, validateImageOnly } from '@/lib/uploadConstraints'
import { revalidateDeveloperCaches } from '@/hooks/entityCaches.hooks'

export const Developers: CollectionConfig = {
  slug: 'developers',
  labels: { singular: { en: labels["developers"].labels.singular.en, ar: labels["developers"].labels.singular.ar }, plural: { en: labels["developers"].labels.plural.en, ar: labels["developers"].labels.plural.ar } },
  admin: {
    useAsTitle: 'name',
    group: labels['developers'].group,
    defaultColumns: ['name', 'developerLicenseNumber', 'licenseExpiryDate', 'slug'],
  },
  access: {
    read: agentOwnedRead('assignedAgent'),
    create: isAdminOrAgent,
    update: agentOwnedWrite('assignedAgent'),
    delete: deleteSuperAdminOnly,
  },
  hooks: {
    beforeChange: [
      ({ req, data, operation }) => {
        if (operation === 'create' && req.user && data.assignedAgent === undefined) {
          data.assignedAgent = req.user.id
        }
        return data
      },
    ],
    afterChange: [revalidateDeveloperCaches],
    afterDelete: [revalidateDeveloperCaches],
  },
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
          label: labels['developers'].fields.name,
        },
        {
          // Localized for Arabic URLs; see propertyListingTab.ts for why
          // `required` is intentionally omitted.
          name: 'slug',
          type: 'text',
          localized: true,
          unique: true,
          admin: { width: '50%' },
          label: labels['developers'].fields.slug,
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'developerLicenseNumber',
          type: 'text',
          admin: {
            width: '50%',
            description: labels['developers'].descriptions['developerLicenseNumber'],
          },
          label: labels['developers'].fields['developerLicenseNumber'],
        },
        {
          name: 'licenseExpiryDate',
          type: 'date',
          admin: { width: '50%', date: { pickerAppearance: 'dayOnly' } },
          label: labels['developers'].fields['licenseExpiryDate'],
        },
      ],
    },
    {
      name: 'assignedAgent',
      type: 'relationship',
      relationTo: 'users',
      label: labels['developers'].fields.assignedAgent,
      index: true,
      filterOptions: { role: { equals: 'agent' } },
      admin: {
        description: labels['developers'].descriptions['assignedAgent'],
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'website',
          type: 'text',
          admin: { width: '50%' },
          // Deliberately NOT localized — a URL reads identically in every locale,
          // and `audit-localized-flags` already classifies it as an identifier.
          // See migrations/20260924_140000_unlocalize_identity_fields.ts.
          label: labels['developers'].fields.website,
        },
        {
          name: 'logo',
          type: 'upload',
          relationTo: 'media',
          filterOptions: imageOnlyFilterOptions,
          validate: validateImageOnly,
          admin: { width: '50%' },
          label: labels['developers'].fields.logo,
        },
      ],
    },
    {
      name: 'description',
      type: 'textarea',
      localized: true,
      label: labels['developers'].fields.description,
    },
  ],
}
