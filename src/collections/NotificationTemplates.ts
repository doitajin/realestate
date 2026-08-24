import type { CollectionConfig } from 'payload'
import { isAdmin, isSuperAdmin, deleteSuperAdminOnly } from '@/access'

// Notification Templates (doc §3 "Notification Templates Editor").
// Admin-managed, automated notification templates (email / in-app) with
// {{variable}} tokens. Read: admin + super_admin. Create/Update: super_admin.
// Delete: super_admin only. Role-gated (not plugin-seeded) like FeatureFlags.
export const NotificationTemplates: CollectionConfig = {
  slug: 'notification-templates',
  admin: {
    useAsTitle: 'name',
    group: 'Customer Engagement',
    defaultColumns: ['key', 'channel', 'category', 'enabled', 'updatedAt'],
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
      label: 'Template Key',
      admin: { description: 'Stable machine key used by the system to resolve this template (e.g. enquiry_received).' },
    },
    {
      name: 'name',
      type: 'text',
      required: true,
      label: 'Display Name',
    },
    {
      name: 'category',
      type: 'select',
      options: [
        { label: 'Enquiry', value: 'enquiry' },
        { label: 'Viewing', value: 'viewing' },
        { label: 'Property', value: 'property' },
        { label: 'Lead', value: 'lead' },
        { label: 'Account', value: 'account' },
        { label: 'System', value: 'system' },
      ],
      defaultValue: 'system',
    },
    {
      name: 'channel',
      type: 'select',
      options: [
        { label: 'In-app only', value: 'in_app' },
        { label: 'Email only', value: 'email' },
        { label: 'Email + In-app', value: 'both' },
      ],
      defaultValue: 'both',
      label: 'Delivery Channel',
    },
    {
      name: 'enabled',
      type: 'checkbox',
      defaultValue: true,
      index: true,
    },
    {
      name: 'subject',
      type: 'text',
      label: 'Email Subject',
      admin: { description: 'Supports {{variable}} tokens, e.g. "New enquiry from {{customerName}}".' },
    },
    {
      name: 'body',
      type: 'textarea',
      required: true,
      label: 'Message Body',
      admin: { description: 'Template body. Use {{variable}} tokens (see Variables list).' },
    },
    {
      name: 'variables',
      type: 'array',
      label: 'Available Variables',
      admin: { description: 'Document the {{tokens}} this template supports. Shown as a reference when editing/previewing.' },
      fields: [
        {
          name: 'token',
          type: 'text',
          required: true,
          label: 'Token (without braces)',
          admin: { placeholder: 'customerName' },
        },
        {
          name: 'description',
          type: 'text',
          label: 'Description',
        },
      ],
    },
    {
      name: 'sampleData',
      type: 'json',
      label: 'Sample Data (for preview)',
      admin: {
        description: 'JSON object of sample values used to preview token substitution, e.g. {"customerName":"Ajin","propertyTitle":"Marina Heights"}.',
      },
    },
  ],
}
