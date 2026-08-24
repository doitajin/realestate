import type { CollectionConfig } from 'payload'
import { isPublic, permCreate, permUpdate, deleteSuperAdminOnly } from '@/access'

export const Agents: CollectionConfig = {
  slug: 'agents',
  admin: {
    useAsTitle: 'name',
    group: 'Agency Operations',
  },
  access: {
    read: isPublic,
    create: permCreate('agents'),
    update: permUpdate('agents'),
    delete: deleteSuperAdminOnly,
  },
  hooks: {
    beforeChange: [
      async ({ data, req, operation }) => {
        if (operation !== 'create' && operation !== 'update') return data
        if (!data.user) return data
        const user = await req.payload.findByID({ collection: 'users', id: String(data.user) })
        if (!user || (user as any).role !== 'agent') {
          throw new Error('Associated user must have the agent role.')
        }
        return data
      },
    ],
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'name', type: 'text', required: true, admin: { width: '50%' } },
        { name: 'user', type: 'relationship', relationTo: 'users', required: true, index: true, admin: { width: '50%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'licenseNumber', type: 'text', admin: { width: '50%' } },
        { name: 'phone', type: 'text', admin: { width: '50%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'email', type: 'email', admin: { width: '50%' } },
        { name: 'photo', type: 'upload', relationTo: 'media', admin: { width: '50%' } },
      ],
    },
    { name: 'bio', type: 'textarea', localized: true },
  ],
}
