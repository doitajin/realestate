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

export const LeadActivities: CollectionConfig = {
  slug: 'lead-activities',
  admin: {
    useAsTitle: 'summary',
    group: 'CRM',
    defaultColumns: ['lead', 'agent', 'type', 'createdAt'],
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
  },
  fields: [
    {
      name: 'lead',
      type: 'relationship',
      relationTo: 'enquiries',
      required: true,
      index: true,
    },
    {
      name: 'agent',
      type: 'relationship',
      relationTo: 'users',
      index: true,
      filterOptions: { role: { equals: 'agent' } },
    },
    {
      name: 'type',
      type: 'select',
      options: [
        { label: 'Call', value: 'call' },
        { label: 'WhatsApp', value: 'whatsapp' },
        { label: 'Email', value: 'email' },
        { label: 'Meeting', value: 'meeting' },
        { label: 'Note', value: 'note' },
        { label: 'Viewing', value: 'viewing' },
        { label: 'Follow-up', value: 'follow_up' },
        { label: 'Status Change', value: 'status_change' },
      ],
      defaultValue: 'note',
      required: true,
      index: true,
    },
    {
      name: 'summary',
      type: 'text',
      required: true,
    },
    {
      name: 'notes',
      type: 'textarea',
    },
    {
      name: 'outcome',
      type: 'select',
      options: [
        { label: 'Answered', value: 'answered' },
        { label: 'No Answer', value: 'no_answer' },
        { label: 'Busy', value: 'busy' },
        { label: 'Interested', value: 'interested' },
        { label: 'Not Interested', value: 'not_interested' },
        { label: 'Call Back', value: 'call_back' },
      ],
    },
    {
      name: 'durationMinutes',
      type: 'number',
      min: 0,
    },
    {
      name: 'nextAction',
      type: 'text',
    },
  ],
}
