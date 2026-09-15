import type { CollectionConfig } from 'payload'
import { createByAdmin, deleteSuperAdminOnly } from '@/access'
import { collections as labels } from '@/i18n'

const ownOrAdmin = ({ req: { user } }: any) => {
  if (!user) return false
  if (user.role === 'super_admin' || user.role === 'admin') return true
  return { user: { equals: user.id } }
}

export const Notifications: CollectionConfig = {
  slug: 'notifications',
  labels: { singular: { en: labels["notifications"].labels.singular.en, ar: labels["notifications"].labels.singular.ar }, plural: { en: labels["notifications"].labels.plural.en, ar: labels["notifications"].labels.plural.ar } },
  admin: {
    useAsTitle: 'title',
    group: labels['notifications'].group,
    defaultColumns: ['title', 'type', 'user', 'readAt'],
    components: {
      afterList: [
        {
          path: '@/components/admin/CollectionStatusChart#CollectionStatusChart',
          clientProps: { fieldName: 'type', title: 'Notification type distribution' },
        },
      ],
    },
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
      localized: true,
      label: labels['notifications'].fields.title,
    },
    {
      name: 'message',
      type: 'textarea',
      localized: true, label: labels['notifications'].fields.message,
    },
    {
      name: 'type',
      type: 'select',
      label: labels['notifications'].fields.type,
      options: [
        { label: labels['notifications'].options['type']['system'], value: 'system' },
        { label: labels['notifications'].options['type']['lead'], value: 'lead' },
        { label: labels['notifications'].options['type']['viewing'], value: 'viewing' },
        { label: labels['notifications'].options['type']['property'], value: 'property' },
        { label: labels['notifications'].options['type']['enquiry'], value: 'enquiry' },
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

