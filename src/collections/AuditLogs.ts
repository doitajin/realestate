import type { CollectionConfig } from 'payload'

// Audit trail (spec §39–41, §93, §101). Immutable: only the system writes
// via hooks (overrideAccess); super admins can read, nobody edits/deletes.
export const AuditLogs: CollectionConfig = {
  slug: 'audit-logs',
  admin: {
    useAsTitle: 'action',
    group: 'System & Settings',
    defaultColumns: ['action', 'actor', 'resource', 'resourceId', 'createdAt'],
    listSearchableFields: ['action', 'resource', 'resourceId'],
  },
  access: {
    read: ({ req: { user } }) =>
      !!user && (user.role === 'super_admin' || user.role === 'admin'),
    create: () => false, // written only by hooks with overrideAccess
    update: () => false,
    delete: () => false,
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'actor', type: 'relationship', relationTo: 'users', index: true, admin: { width: '50%' } },
        { name: 'action', type: 'select',
          required: true,
          index: true,
          options: [
            { label: 'User Created', value: 'user_created' },
            { label: 'User Suspended', value: 'user_suspended' },
            { label: 'User Reactivated', value: 'user_reactivated' },
            { label: 'User Deleted', value: 'user_deleted' },
            { label: 'Role Changed', value: 'role_changed' },
            { label: 'Role Created', value: 'role_created' },
            { label: 'Role Updated', value: 'role_updated' },
            { label: 'Role Deleted', value: 'role_deleted' },
            { label: 'Permission Changed', value: 'permission_changed' },
            { label: 'Property Published', value: 'property_published' },
            { label: 'Property Archived', value: 'property_archived' },
            { label: 'Price Changed', value: 'price_changed' },
            { label: 'Lead Assigned', value: 'lead_assigned' },
            { label: 'Lead Status Changed', value: 'lead_status_changed' },
            { label: 'Viewing Cancelled', value: 'viewing_cancelled' },
            { label: 'Settings Changed', value: 'settings_changed' },
          ],
          admin: { width: '50%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'resource', type: 'text', index: true, admin: { width: '50%' } },
        { name: 'resourceId', type: 'text', index: true, admin: { width: '50%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'oldValue', type: 'json', label: 'Old Value (redacted)', admin: { width: '50%' } },
        { name: 'newValue', type: 'json', label: 'New Value (redacted)', admin: { width: '50%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'ip', type: 'text', admin: { width: '50%' } },
        { name: 'userAgent', type: 'text', admin: { width: '50%' } },
      ],
    },
  ],
}
