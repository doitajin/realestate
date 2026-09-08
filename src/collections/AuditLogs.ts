import type { CollectionConfig } from 'payload'
import { collections as labels } from '@/i18n'

export const AuditLogs: CollectionConfig = {
  slug: 'audit-logs',
  labels: { singular: { en: labels["audit-logs"].labels.singular.en, ar: labels["audit-logs"].labels.singular.ar }, plural: { en: labels["audit-logs"].labels.plural.en, ar: labels["audit-logs"].labels.plural.ar } },
  admin: {
    useAsTitle: 'action',
    group: labels['audit-logs'].group,
    defaultColumns: ['action', 'actor', 'resource', 'resourceId', 'createdAt'],
    listSearchableFields: ['action', 'resource', 'resourceId'],
  },
  access: {
    read: ({ req: { user } }) =>
      !!user && (user.role === 'super_admin' || user.role === 'admin'),
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'actor', type: 'relationship', relationTo: 'users', index: true, admin: { width: '50%' }, label: labels['audit-logs'].fields.actor },
        { name: 'action', type: 'select',
          required: true,
          index: true,
          label: labels['audit-logs'].fields.action,
          options: [
            { label: labels['audit-logs'].options.action.user_created, value: 'user_created' },
            { label: labels['audit-logs'].options.action.user_suspended, value: 'user_suspended' },
            { label: labels['audit-logs'].options.action.user_reactivated, value: 'user_reactivated' },
            { label: labels['audit-logs'].options.action.user_deleted, value: 'user_deleted' },
            { label: labels['audit-logs'].options.action.role_changed, value: 'role_changed' },
            { label: labels['audit-logs'].options.action.role_created, value: 'role_created' },
            { label: labels['audit-logs'].options.action.role_updated, value: 'role_updated' },
            { label: labels['audit-logs'].options.action.role_deleted, value: 'role_deleted' },
            { label: labels['audit-logs'].options.action.permission_changed, value: 'permission_changed' },
            { label: labels['audit-logs'].options.action.property_published, value: 'property_published' },
            { label: labels['audit-logs'].options.action.property_archived, value: 'property_archived' },
            { label: labels['audit-logs'].options.action.price_changed, value: 'price_changed' },
            { label: labels['audit-logs'].options.action.lead_assigned, value: 'lead_assigned' },
            { label: labels['audit-logs'].options.action.lead_status_changed, value: 'lead_status_changed' },
            { label: labels['audit-logs'].options.action.viewing_cancelled, value: 'viewing_cancelled' },
            { label: labels['audit-logs'].options.action.settings_changed, value: 'settings_changed' },
            { label: labels['audit-logs'].options.action.review_pending, value: 'review_pending' },
            { label: labels['audit-logs'].options.action.review_approved, value: 'review_approved' },
            { label: labels['audit-logs'].options.action.review_rejected, value: 'review_rejected' },
            { label: labels['audit-logs'].options.action.review_flagged, value: 'review_flagged' },
          ],
          admin: { width: '50%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'resource', type: 'text', index: true, admin: { width: '50%' }, label: labels['audit-logs'].fields.resource },
        { name: 'resourceId', type: 'text', index: true, admin: { width: '50%' }, label: labels['audit-logs'].fields.resourceId },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'oldValue', type: 'json', label: labels['audit-logs'].fields.oldValue, admin: { width: '50%' } },
        { name: 'newValue', type: 'json', label: labels['audit-logs'].fields.newValue, admin: { width: '50%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'ip', type: 'text', admin: { width: '50%' }, label: labels['audit-logs'].fields.ip },
        { name: 'userAgent', type: 'text', admin: { width: '50%' }, label: labels['audit-logs'].fields.userAgent },
      ],
    },
  ],
}
