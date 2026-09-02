import type { CollectionConfig } from 'payload'
import {
  agentOwnedRead,
  agentOwnedWrite,
  isAdminOrAgent,
  deleteSuperAdminOnly,
} from '@/access'
import { collections as labels } from '@/i18n/payload/collection-labels'

export const Developers: CollectionConfig = {
  slug: 'developers',
  labels: labels['developers'].labels,
  admin: {
    useAsTitle: 'name',
    group: labels['developers'].group,
  },
  access: {
    read: agentOwnedRead('assignedAgent'),
    create: isAdminOrAgent,
    update: agentOwnedWrite('assignedAgent'),
    delete: deleteSuperAdminOnly,
  },
  hooks: {
    beforeChange: [
      ({ req, data }) => {
        if (req.user && !data.assignedAgent) data.assignedAgent = req.user.id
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
          label: labels['developers'].fields.website,
        },
        {
          name: 'logo',
          type: 'upload',
          relationTo: 'media',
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
