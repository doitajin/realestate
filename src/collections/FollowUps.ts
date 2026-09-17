import type { CollectionConfig } from 'payload'
import { deleteSuperAdminOnly } from '@/access'
import { collections as labels } from '@/i18n'
import { enforceAgentLeadScope } from '@/hooks/crm.hooks'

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
 * "allowed" and never scopes the new row. Lead ownership is therefore
 * enforced by `enforceAgentLeadScope` on every creation path (including the
 * Admin UI), not by the access function alone.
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
      enforceAgentLeadScope,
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
            { label: labels['follow-ups'].options['priority']['low'], value: 'low' },
            { label: labels['follow-ups'].options['priority']['normal'], value: 'normal' },
            { label: labels['follow-ups'].options['priority']['high'], value: 'high' },
            { label: labels['follow-ups'].options['priority']['urgent'], value: 'urgent' },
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
        { name: 'type', type: 'select',
          label: labels['follow-ups'].fields.type,
          options: [
            { label: labels['follow-ups'].options['type']['call'], value: 'call' },
            { label: labels['follow-ups'].options['type']['email'], value: 'email' },
            { label: labels['follow-ups'].options['type']['whatsapp'], value: 'whatsapp' },
            { label: labels['follow-ups'].options['type']['visit'], value: 'visit' },
            { label: labels['follow-ups'].options['type']['other'], value: 'other' },
          ],
          defaultValue: 'call',
          admin: { width: '50%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'status', type: 'select',
          label: labels['follow-ups'].fields.status,
          options: [
            { label: labels['follow-ups'].options['status']['pending'], value: 'pending' },
            { label: labels['follow-ups'].options['status']['in_progress'], value: 'in_progress' },
            { label: labels['follow-ups'].options['status']['completed'], value: 'completed' },
            { label: labels['follow-ups'].options['status']['cancelled'], value: 'cancelled' },
            { label: labels['follow-ups'].options['status']['overdue'], value: 'overdue' },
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



