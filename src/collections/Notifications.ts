import type { CollectionConfig } from 'payload'
import { permCreate, deleteSuperAdminOnly } from '@/access'

const ownOrAdmin = ({ req: { user } }: any) => {
  if (!user) return false
  if (user.role === 'super_admin' || user.role === 'admin') return true
  return { user: { equals: user.id } }
}

export const Notifications: CollectionConfig = {
  slug: 'notifications',
  admin: {
    useAsTitle: 'title',
    group: 'Customer Engagement',
    defaultColumns: ['title', 'type', 'user', 'readAt'],
  },
  access: {
    read: ownOrAdmin,
    create: permCreate('notifications'),
    update: ownOrAdmin,
    delete: deleteSuperAdminOnly,
  },
  fields: [
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      index: true,
    },
    {
      name: 'title',
      type: 'text',
      required: true,
    },
    {
      name: 'message',
      type: 'textarea',
    },
    {
      name: 'type',
      type: 'select',
      options: [
        { label: 'System', value: 'system' },
        { label: 'Lead', value: 'lead' },
        { label: 'Viewing', value: 'viewing' },
        { label: 'Property', value: 'property' },
        { label: 'Enquiry', value: 'enquiry' },
      ],
      defaultValue: 'system',
    },
    {
      name: 'link',
      type: 'text',
    },
    {
      name: 'readAt',
      type: 'date',
    },
  ],
}