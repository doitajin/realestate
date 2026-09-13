import type { CollectionConfig } from 'payload'
import { collections as labels } from '@/i18n'

/**
 * Per-user daily AI usage counter backing the `/api/ai/assistant` quota (F1).
 * One row per user per UTC day; the row is upserted (count incremented) on
 * every assistant request. Not exposed in the admin nav — kept internal, but
 * admins can inspect it via direct URL if needed.
 */
export const AiUsage: CollectionConfig = {
  slug: 'ai-usage',
  labels: {
    singular: labels['ai-usage'].labels.singular,
    plural: labels['ai-usage'].labels.plural,
  },
  admin: {
    useAsTitle: 'id',
    hidden: ({ user }) => user?.role !== 'super_admin' && user?.role !== 'admin',
    defaultColumns: ['user', 'day', 'count'],
  },
  access: {
    read: ({ req: { user } }) =>
      !!user && (user.role === 'super_admin' || user.role === 'admin'),
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    { name: 'user', type: 'relationship', relationTo: 'users', required: true, index: true },
    { name: 'day', type: 'text', required: true, index: true, admin: { description: 'UTC YYYY-MM-DD' } },
    { name: 'count', type: 'number', required: true, defaultValue: 0, min: 0 },
  ],
  // One counter row per user per day.
  indexes: [
    {
      fields: ['user', 'day'],
      unique: true,
    },
  ],
  timestamps: false,
}
