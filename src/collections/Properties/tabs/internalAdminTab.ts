import type { Tab } from 'payload'
import { collections as labels } from '@/i18n'
import { fieldAdminOnly } from '@/access'

export const internalAdminTab: Tab = {
  label: labels['properties'].tabs.internalAdminOnly,
  fields: [
    {
      name: 'reference',
      type: 'text',
      label: labels['properties'].fields['reference'],
      unique: true,
      index: true,
      admin: { readOnly: true, description: labels['properties'].descriptions['reference'] },
      access: { create: fieldAdminOnly, update: fieldAdminOnly },
    },
    {
      name: 'propertyCondition',
      type: 'select',
      label: labels['properties'].fields['propertyCondition'],
      options: [
        { label: labels['properties'].options['propertyCondition']['new'], value: 'new' },
        { label: labels['properties'].options['propertyCondition']['excellent'], value: 'excellent' },
        { label: labels['properties'].options['propertyCondition']['good'], value: 'good' },
        { label: labels['properties'].options['propertyCondition']['needs_renovation'], value: 'needs_renovation' },
        { label: labels['properties'].options['propertyCondition']['under_renovation'], value: 'under_renovation' },
      ],
      admin: { description: labels['properties'].descriptions['propertyCondition'] },
    },
    {
      name: 'statusHistory',
      type: 'array',
      label: labels['properties'].tabs.statusChangeHistory,
      admin: { readOnly: true, description: labels['properties'].descriptions['statusHistory'] },
      access: { create: fieldAdminOnly, update: fieldAdminOnly },
      fields: [
        { name: 'from', type: 'text', label: labels['properties'].fields['statusHistory.from'] },
        { name: 'to', type: 'text', label: labels['properties'].fields['statusHistory.to'] },
        { name: 'changedBy', type: 'relationship', label: labels['properties'].fields['statusHistory.changedBy'], relationTo: 'users' },
        { name: 'changedAt', type: 'date', label: labels['properties'].fields['statusHistory.changedAt'] },
        { name: 'reason', type: 'text', label: labels['properties'].fields['statusHistory.reason'] },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'featured', type: 'checkbox', label: labels['properties'].fields['featured'], defaultValue: false, index: true, access: { create: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: labels['properties'].descriptions['featured'] } },
        { name: 'featuredUntil', type: 'date', label: labels['properties'].fields['featuredUntil'], access: { create: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: labels['properties'].descriptions['featuredUntil'] } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'publishedAt', type: 'date', label: labels['properties'].fields['publishedAt'], admin: { readOnly: true, width: '50%', description: labels['properties'].descriptions['publishedAt'] } },
        { name: 'expiresAt', type: 'date', label: labels['properties'].fields['expiresAt'], admin: { width: '50%', description: labels['properties'].descriptions['expiresAt'] } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'verifiedAt', type: 'date', label: labels['properties'].fields['verifiedAt'], access: { create: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: labels['properties'].descriptions['verifiedAt'] } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'internalNotes', type: 'textarea', label: labels['properties'].fields['internalNotes'], access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: labels['properties'].descriptions['internalNotes'] } },
        { name: 'rejectionReason', type: 'textarea', label: labels['properties'].fields['rejectionReason'], access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: labels['properties'].descriptions['rejectionReason'] } },
      ],
    },
  ],
}
