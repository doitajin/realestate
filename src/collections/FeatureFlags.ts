import type { CollectionConfig } from 'payload'
import { isAdmin, isSuperAdmin, deleteSuperAdminOnly } from '@/access'

// Feature flags (spec §61). Platform configuration: super-admin managed.
// Read: admin + super_admin. Create/Update: super_admin only. Delete: super_admin only.
export const FeatureFlags: CollectionConfig = {
  slug: 'feature-flags',
  admin: {
    useAsTitle: 'key',
    group: 'System & Settings',
    defaultColumns: ['key', 'enabled', 'environment', 'updatedAt'],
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
    },
    {
      name: 'label',
      type: 'text',
    },
    {
      name: 'description',
      type: 'textarea',
    },
    {
      name: 'enabled',
      type: 'checkbox',
      defaultValue: false,
      index: true,
    },
    {
      name: 'environment',
      type: 'select',
      options: [
        { label: 'All', value: 'all' },
        { label: 'Development', value: 'development' },
        { label: 'Production', value: 'production' },
      ],
      defaultValue: 'all',
    },
    {
      name: 'rollout',
      type: 'number',
      min: 0,
      max: 100,
      defaultValue: 100,
      label: 'Rollout %',
    },
  ],
}
