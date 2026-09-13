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

export const LeadActivities: CollectionConfig = {
  slug: 'lead-activities',
  labels: { singular: { en: labels["lead-activities"].labels.singular.en, ar: labels["lead-activities"].labels.singular.ar }, plural: { en: labels["lead-activities"].labels.plural.en, ar: labels["lead-activities"].labels.plural.ar } },
  admin: {
    useAsTitle: 'summary',
    group: labels['lead-activities'].group,
    defaultColumns: ['lead', 'agent', 'type', 'createdAt'],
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
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'lead', type: 'relationship', relationTo: 'enquiries', required: true, index: true, admin: { width: '50%' }, label: labels['lead-activities'].fields.lead },
        { name: 'agent', type: 'relationship', relationTo: 'users', index: true, filterOptions: { role: { equals: 'agent' } }, admin: { width: '50%' }, label: labels['lead-activities'].fields.agent },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'type', type: 'select',
          label: labels['lead-activities'].fields.type,
          options: [
            { label: labels['lead-activities'].options['type']['call'], value: 'call' },
            { label: labels['lead-activities'].options['type']['whatsapp'], value: 'whatsapp' },
            { label: labels['lead-activities'].options['type']['email'], value: 'email' },
            { label: labels['lead-activities'].options['type']['meeting'], value: 'meeting' },
            { label: labels['lead-activities'].options['type']['note'], value: 'note' },
            { label: labels['lead-activities'].options['type']['viewing'], value: 'viewing' },
            { label: labels['lead-activities'].options['type']['follow_up'], value: 'follow_up' },
            { label: labels['lead-activities'].options['type']['status_change'], value: 'status_change' },
          ],
          defaultValue: 'note',
          required: true,
          index: true,
          admin: { width: '50%' } },
        { name: 'summary', type: 'text', required: true, localized: true, admin: { width: "50%" }, label: labels['lead-activities'].fields.summary },
      ],
    },
    { name: 'notes', type: 'textarea', localized: true, label: labels['lead-activities'].fields.notes },
    {
      type: 'row',
      fields: [
        { name: 'outcome', type: 'select',
          label: labels['lead-activities'].fields.outcome,
          options: [
            { label: labels['lead-activities'].options['outcome']['answered'], value: 'answered' },
            { label: labels['lead-activities'].options['outcome']['no_answer'], value: 'no_answer' },
            { label: labels['lead-activities'].options['outcome']['busy'], value: 'busy' },
            { label: labels['lead-activities'].options['outcome']['interested'], value: 'interested' },
            { label: labels['lead-activities'].options['outcome']['not_interested'], value: 'not_interested' },
            { label: labels['lead-activities'].options['outcome']['call_back'], value: 'call_back' },
          ],
          admin: { width: '50%' } },
        { name: 'durationMinutes', type: 'number', min: 0, admin: { width: '50%' }, label: labels['lead-activities'].fields.durationMinutes },
      ],
    },
    { name: 'nextAction', type: 'text', localized: true, label: labels['lead-activities'].fields.nextAction },
  ],
}



