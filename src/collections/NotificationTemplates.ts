import type { CollectionConfig } from 'payload'
import { deleteSuperAdminOnly } from '@/access'
import { collections as labels } from '@/i18n'
import { clearNotificationTemplateCache } from '@/lib/notificationTemplates'

// Resolved templates are cached for 60s (see lib/notificationTemplates.ts), so a
// save must evict the entry or editors wait out the TTL before seeing changes.
const invalidateCache = ({ doc }: any) => {
  if (doc?.key) clearNotificationTemplateCache(doc.key)
  return doc
}

export const NotificationTemplates: CollectionConfig = {
  slug: 'notification-templates',
  labels: { singular: { en: labels["notification-templates"].labels.singular.en, ar: labels["notification-templates"].labels.singular.ar }, plural: { en: labels["notification-templates"].labels.plural.en, ar: labels["notification-templates"].labels.plural.ar } },
  admin: {
    useAsTitle: 'name',
    group: labels['notification-templates'].group,
    defaultColumns: ['key', 'channel', 'category', 'enabled', 'updatedAt'],
    description: labels['notification-templates'].descriptions['editableCopyForSystemNotificationsTheKey'],
  },
  hooks: {
    afterChange: [invalidateCache],
    afterDelete: [invalidateCache],
  },
  access: {
    read: ({ req: { user } }) =>
      !!user && (user.role === 'super_admin' || user.role === 'admin'),
    create: ({ req: { user } }) => user?.role === 'super_admin',
    update: ({ req: { user } }) => user?.role === 'super_admin',
    delete: deleteSuperAdminOnly,
  },
  fields: [
    {
      name: 'key',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      label: labels['notification-templates'].fields.key,
      admin: { description: labels['notification-templates'].descriptions['key'] },
    },
    {
      name: 'name',
      type: 'text',
      required: true,
      localized: true,
      label: labels['notification-templates'].fields.name,
    },
    {
      name: 'category',
      type: 'select',
      label: labels['notification-templates'].fields.category,
      options: [
        { label: labels['notification-templates'].options['category']['enquiry'], value: 'enquiry' },
        { label: labels['notification-templates'].options['category']['viewing'], value: 'viewing' },
        { label: labels['notification-templates'].options['category']['property'], value: 'property' },
        { label: labels['notification-templates'].options['category']['lead'], value: 'lead' },
        { label: labels['notification-templates'].options['category']['account'], value: 'account' },
        { label: labels['notification-templates'].options['category']['system'], value: 'system' },
      ],
      defaultValue: 'system',
    },
    {
      name: 'channel',
      type: 'select',
      label: labels['notification-templates'].fields.channel,
      options: [
        { label: labels['notification-templates'].options['channel']['in_app'], value: 'in_app' },
        { label: labels['notification-templates'].options['channel']['email'], value: 'email' },
        { label: labels['notification-templates'].options['channel']['both'], value: 'both' },
      ],
      defaultValue: 'both',
      admin: {
        description: labels['notification-templates'].descriptions['channel'],
      },
    },
    {
      name: 'enabled',
      type: 'checkbox',
      defaultValue: true,
      index: true,
      label: labels['notification-templates'].fields.enabled,
      admin: {
        description: labels['notification-templates'].descriptions['enabled'],
      },
    },
    {
      name: 'subject',
      type: 'text',
      localized: true,
      label: labels['notification-templates'].fields.subject,
      admin: { description: labels['notification-templates'].descriptions['subject'] },
    },
    {
      name: 'body',
      type: 'textarea',
      required: true,
      localized: true,
      label: labels['notification-templates'].fields.body,
      admin: { description: labels['notification-templates'].descriptions['body'] },
    },
    {
      name: 'variables',
      type: 'array',
      label: labels['notification-templates'].fields.variables,
      admin: { description: labels['notification-templates'].descriptions['variables'] },
      fields: [
        {
          name: 'token',
          type: 'text',
          required: true,
          label: labels['notification-templates'].fields.token,
          admin: { placeholder: 'customerName' },
        },
        {
          name: 'description',
          type: 'text',
          label: labels['notification-templates'].fields.description,
        },
      ],
    },
    {
      name: 'sampleData',
      type: 'json',
      label: labels['notification-templates'].fields.sampleData,
      admin: {
        description: labels['notification-templates'].descriptions['sampleData'],
      },
    },
  ],
}
