import type { CollectionConfig } from 'payload'
import {
  agentOwnedRead,
  agentOwnedWrite,
  isAdminOrAgent,
  deleteSuperAdminOnly,
} from '@/access'

export const Developers: CollectionConfig = {
  slug: 'developers',
  admin: {
    useAsTitle: 'name',
    group: 'Listings',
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
        },
        {
          name: 'slug',
          type: 'text',
          unique: true,
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'assignedAgent',
      type: 'relationship',
      relationTo: 'users',
      label: 'Assigned Agent',
      index: true,
      filterOptions: { role: { equals: 'agent' } },
      admin: {
        description: 'Agent who manages this developer record. Agents see and edit only developers assigned to them.',
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'website',
          type: 'text',
          admin: { width: '50%' },
        },
        {
          name: 'logo',
          type: 'upload',
          relationTo: 'media',
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'description',
      type: 'textarea',
      localized: true,
    },
  ],
}
