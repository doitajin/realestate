import type { CollectionConfig } from 'payload'
import { isAdmin, isSuperAdmin, deleteSuperAdminOnly } from '@/access'
import { collections as labels } from '@/i18n'

export const FeatureFlags: CollectionConfig = {
  slug: 'feature-flags',
  labels: { singular: { en: labels["feature-flags"].labels.singular.en, ar: labels["feature-flags"].labels.singular.ar }, plural: { en: labels["feature-flags"].labels.plural.en, ar: labels["feature-flags"].labels.plural.ar } },
  admin: {
    useAsTitle: 'key',
    group: labels['feature-flags'].group,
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
      label: labels['feature-flags'].fields.key,
    },
    {
      name: 'label',
      type: 'text',
      localized: true, label: labels['feature-flags'].fields.label,
    },
    {
      name: 'description',
      type: 'textarea',
      localized: true, label: labels['feature-flags'].fields.description,
    },
    {
      name: 'enabled',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      label: labels['feature-flags'].fields.enabled,
    },
    {
      name: 'environment',
      type: 'select',
      label: labels['feature-flags'].fields.environment,
      options: [
        { label: { en: 'All', ar: 'الكل' }, value: 'all' },
        { label: { en: 'Development', ar: 'التطوير' }, value: 'development' },
        { label: { en: 'Production', ar: 'الإنتاج' }, value: 'production' },
      ],
      defaultValue: 'all',
    },
    {
      name: 'rollout',
      type: 'number',
      min: 0,
      max: 100,
      defaultValue: 100,
      label: labels['feature-flags'].fields.rollout,
    },
  ],
}


