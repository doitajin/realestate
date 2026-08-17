import type { CollectionConfig } from 'payload'
import { isPublic, createByAdmin, isAdmin, deleteSuperAdminOnly } from '@/access'

/**
 * Public agent profile. Linked 1:1 to a users record with role `agent`.
 * Property assignment references the underlying `users` record (see Properties.assignedAgent).
 */
export const Agents: CollectionConfig = {
  slug: 'agents',
  admin: {
    useAsTitle: 'name',
    group: 'Operations',
  },
  access: {
    read: isPublic,
    create: createByAdmin,
    update: isAdmin,
    delete: deleteSuperAdminOnly,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      index: true,
      validate: async (value: any, options: any) => {
        if (!value) return true
        const { payload, operation } = options as any
        if (operation === 'create' || operation === 'update') {
          const user = await payload.findByID({ collection: 'users', id: String(value) })
          if (!user || user.role !== 'agent') return 'Associated user must have the agent role.'
        }
        return true
      },
    },
    {
      name: 'licenseNumber',
      type: 'text',
    },
    {
      name: 'bio',
      type: 'textarea',
      localized: true,
    },
    {
      name: 'photo',
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'phone',
      type: 'text',
    },
    {
      name: 'email',
      type: 'email',
    },
  ],
}
