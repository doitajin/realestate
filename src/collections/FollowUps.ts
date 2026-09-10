import type { CollectionConfig } from 'payload'
import { deleteSuperAdminOnly } from '@/access'
import { collections as labels } from '@/i18n'

const agentScopedRead = ({ req: { user } }: any) => {
  if (!user) return false
  if (user.role === 'super_admin' || user.role === 'admin') return true
  if (user.role === 'agent') return { agent: { equals: user.id } }
  return false
}

const agentScopedWrite = ({ req: { user } }: any) => {
  if (!user) return false
  if (user.role === 'super_admin' || user.role === 'admin') return true
  if (user.role === 'agent') return { agent: { equals: user.id } }
  return false
}

/**
 * Create access must be a boolean. `executeAccess` only rejects falsy results,
 * so a WHERE query returned from a `create` access function is treated as
 * "allowed" and never scopes the new row. Row ownership for new follow-ups is
 * enforced by the `/api/agent/follow-ups` handler; `agent` is stamped by the
 * beforeChange hook below.
 */
const agentScopedCreate = ({ req: { user } }: any) =>
  !!user && (user.role === 'super_admin' || user.role === 'admin' || user.role === 'agent')

export const FollowUps: CollectionConfig = {
  slug: 'follow-ups',
  labels: { singular: { en: labels["follow-ups"].labels.singular.en, ar: labels["follow-ups"].labels.singular.ar }, plural: { en: labels["follow-ups"].labels.plural.en, ar: labels["follow-ups"].labels.plural.ar } },
  admin: {
    useAsTitle: 'title',
    group: labels['follow-ups'].group,
    defaultColumns: ['lead', 'agent', 'dueDate', 'status', 'priority'],
    components: {
      afterList: [
        {
          path: '@/components/admin/CollectionStatusChart#CollectionStatusChart',
          clientProps: { fieldName: 'status' },
        },
      ],
    },
  },
  access: {
    read: agentScopedRead,
    create: agentScopedCreate,
    update: agentScopedWrite,
    delete: deleteSuperAdminOnly,
  },
  hooks: {
    beforeChange: [
      ({ req, data }) => {
        if (req.user && !data.agent) data.agent = req.user.id
        return data
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, req, operation }) => {
        if (operation === 'update' && doc.status === 'completed' && !doc.completedAt) {
          await req.payload.update({
            collection: 'follow-ups',
            id: doc.id,
            data: { completedAt: new Date().toISOString() },
            overrideAccess: true,
          })
        }
        return doc
      },
    ],
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'lead', type: 'relationship', relationTo: 'enquiries', index: true, admin: { width: '50%' }, label: labels['follow-ups'].fields.lead },
        { name: 'agent', type: 'relationship', relationTo: 'users', index: true, filterOptions: { role: { equals: 'agent' } }, admin: { width: '50%' }, label: labels['follow-ups'].fields.agent },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'title', type: 'text', required: true, localized: true, admin: { width: "50%" }, label: labels['follow-ups'].fields.title },
        { name: 'priority', type: 'select',
          label: labels['follow-ups'].fields.priority,
          options: [
            { label: { en: 'Low', ar: 'منخفضة' }, value: 'low' },
            { label: { en: 'Normal', ar: 'عادية' }, value: 'normal' },
            { label: { en: 'High', ar: 'عالية' }, value: 'high' },
            { label: { en: 'Urgent', ar: 'عاجلة' }, value: 'urgent' },
          ],
          defaultValue: 'normal',
          admin: { width: '50%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'dueDate', type: 'date', required: true, index: true, admin: { width: '50%' }, label: labels['follow-ups'].fields.dueDate },
        { name: 'dueTime', type: 'text', admin: { width: '50%' }, localized: true, label: labels['follow-ups'].fields.dueTime },
      ],
    },
    { name: 'notes', type: 'textarea', localized: true, label: labels['follow-ups'].fields.notes },
    {
      type: 'row',
      fields: [
        { name: 'status', type: 'select',
          label: labels['follow-ups'].fields.status,
          options: [
            { label: { en: 'Pending', ar: 'قيد الانتظار' }, value: 'pending' },
            { label: { en: 'In Progress', ar: 'قيد التنفيذ' }, value: 'in_progress' },
            { label: { en: 'Completed', ar: 'مكتمل' }, value: 'completed' },
            { label: { en: 'Cancelled', ar: 'ملغى' }, value: 'cancelled' },
            { label: { en: 'Overdue', ar: 'متأخر' }, value: 'overdue' },
          ],
          defaultValue: 'pending',
          required: true,
          index: true,
          admin: { width: '50%' } },
        { name: 'completedAt', type: 'date', admin: { readOnly: true, width: '50%' }, label: labels['follow-ups'].fields.completedAt },
      ],
    },
  ],
}



