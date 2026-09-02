import type { CollectionConfig } from 'payload'
import { createByAdmin, deleteSuperAdminOnly } from '@/access'
import { collections as labels } from '@/i18n/payload/collection-labels'

const ownOrAdmin = ({ req: { user } }: any) => {
  if (!user) return false
  if (user.role === 'super_admin' || user.role === 'admin') return true
  return { user: { equals: user.id } }
}

export const Notifications: CollectionConfig = {
  slug: 'notifications',
  labels: labels['notifications'].labels,
  admin: {
    useAsTitle: 'title',
    group: labels['notifications'].group,
    defaultColumns: ['title', 'type', 'user', 'readAt'],
  },
  access: {
    read: ownOrAdmin,
    create: createByAdmin,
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
      label: labels['notifications'].fields.user,
    },
    {
      name: 'title',
      type: 'text',
      required: true,
      label: labels['notifications'].fields.title,
    },
    {
      name: 'message',
      type: 'textarea',
      label: labels['notifications'].fields.message,
    },
    {
      name: 'type',
      type: 'select',
      label: labels['notifications'].fields.type,
      options: [
        { label: { en: 'System', ar: 'نظام' }, value: 'system' },
        { label: { en: 'Lead', ar: 'عميل محتمل' }, value: 'lead' },
        { label: { en: 'Viewing', ar: 'معاينة' }, value: 'viewing' },
        { label: { en: 'Property', ar: 'عقار' }, value: 'property' },
        { label: { en: 'Enquiry', ar: 'استفسار' }, value: 'enquiry' },
      ],
      defaultValue: 'system',
    },
    {
      name: 'link',
      type: 'text',
      label: labels['notifications'].fields.link,
    },
    {
      name: 'readAt',
      type: 'date',
      label: labels['notifications'].fields.readAt,
    },
  ],
}
