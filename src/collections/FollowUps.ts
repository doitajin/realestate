import type { CollectionConfig } from 'payload'
import { deleteSuperAdminOnly } from '@/access'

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

export const FollowUps: CollectionConfig = {
  slug: 'follow-ups',
  admin: {
    useAsTitle: 'title',
    group: 'CRM & Leads',
    defaultColumns: ['lead', 'agent', 'dueDate', 'status', 'priority'],
  },
  access: {
    read: agentScopedRead,
    create: agentScopedWrite,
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
        { name: 'lead', type: 'relationship', relationTo: 'enquiries', index: true, admin: { width: '50%' } },
        { name: 'agent', type: 'relationship', relationTo: 'users', index: true, filterOptions: { role: { equals: 'agent' } }, admin: { width: '50%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'title', type: 'text', required: true, admin: { width: '50%' } },
        { name: 'priority', type: 'select',
          options: [
            { label: 'Low', value: 'low' },
            { label: 'Normal', value: 'normal' },
            { label: 'High', value: 'high' },
            { label: 'Urgent', value: 'urgent' },
          ],
          defaultValue: 'normal',
          admin: { width: '50%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'dueDate', type: 'date', required: true, index: true, admin: { width: '50%' } },
        { name: 'dueTime', type: 'text', admin: { width: '50%' } },
      ],
    },
    { name: 'notes', type: 'textarea' },
    {
      type: 'row',
      fields: [
        { name: 'status', type: 'select',
          options: [
            { label: 'Pending', value: 'pending' },
            { label: 'In Progress', value: 'in_progress' },
            { label: 'Completed', value: 'completed' },
            { label: 'Cancelled', value: 'cancelled' },
            { label: 'Overdue', value: 'overdue' },
          ],
          defaultValue: 'pending',
          required: true,
          index: true,
          admin: { width: '50%' } },
        { name: 'completedAt', type: 'date', admin: { readOnly: true, width: '50%' } },
      ],
    },
  ],
}
