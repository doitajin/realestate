import type { CollectionConfig } from 'payload'
import { isPublic, permCreate, permUpdate, deleteSuperAdminOnly } from '@/access'
import { collections as labels } from '@/i18n/payload/collection-labels'
import { authMessages } from '@/i18n/messages'

export const Agents: CollectionConfig = {
  slug: 'agents',
  labels: labels['agents'].labels,
  admin: {
    useAsTitle: 'name',
    group: labels['agents'].group,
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
          const lang = (req.user as any)?.preferredLanguage === 'ar' ? 'ar' : 'en'
          throw new Error(authMessages[lang]['auth.agentRoleRequired'])
        }
        return data
      },
    ],
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'name', type: 'text', required: true, admin: { width: '50%' }, label: labels['agents'].fields.name },
        { name: 'user', type: 'relationship', relationTo: 'users', required: true, index: true, admin: { width: '50%' }, label: labels['agents'].fields.user },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'licenseNumber', type: 'text', admin: { width: '50%' }, label: labels['agents'].fields.licenseNumber },
        { name: 'phone', type: 'text', admin: { width: '50%' }, label: labels['agents'].fields.phone },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'email', type: 'email', admin: { width: '50%' }, label: labels['agents'].fields.email },
        { name: 'photo', type: 'upload', relationTo: 'media', admin: { width: '50%' }, label: labels['agents'].fields.photo },
      ],
    },
    { name: 'bio', type: 'textarea', localized: true, label: labels['agents'].fields.bio },
  ],
}
