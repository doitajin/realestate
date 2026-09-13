import type { CollectionConfig } from 'payload'
import {
  agentOwnedRead,
  agentOwnedWrite,
  isAdminOrAgent,
  deleteSuperAdminOnly,
} from '@/access'
import { collections as labels } from '@/i18n'
import { imageOnlyFilterOptions, validateImageOnly } from '@/lib/uploadConstraints'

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
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'name',
          type: 'text',
          required: true,
          admin: { width: '50%' },
          label: labels['developers'].fields.name,
        },
        {
          name: 'slug',
          type: 'text',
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
            description: {
              en: 'Royal Decree 79/2025 — a developer licence is required before any development project is initiated.',
              ar: 'المرسوم السلطاني 79/2025 — يلزم ترخيص مطوّر قبل بدء أي مشروع تطوير.',
            },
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
        description: { en: 'Agent who manages this developer record. Agents see and edit only developers assigned to them.', ar: 'الوكيل الذي يدير سجل المطوّر هذا. يرى الوكلاء ويحررون فقط المطوّرين المسندة إليهم.' },
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'website',
          type: 'text',
          admin: { width: '50%' },
          localized: true, label: labels['developers'].fields.website,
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
