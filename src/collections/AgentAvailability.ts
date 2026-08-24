import type { CollectionConfig } from 'payload'
import { isAdminOrAgent, deleteSuperAdminOnly } from '@/access'

const agentScopedRead = ({ req: { user } }: any) => {
  if (!user) return false
  if (user.role === 'super_admin' || user.role === 'admin') return true
  if (user.role === 'agent') return { agent: { equals: user.id } }
  return false
}

export const AgentAvailability: CollectionConfig = {
  slug: 'agent-availability',
  admin: {
    useAsTitle: 'agent',
    group: 'Agency Operations',
    defaultColumns: ['agent', 'kind', 'dayOfWeek', 'startTime', 'enabled'],
  },
  access: {
    read: agentScopedRead,
    create: isAdminOrAgent,
    update: isAdminOrAgent,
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
      type: 'tabs',
      tabs: [
        {
          label: 'Schedule',
          fields: [
            { name: 'agent', type: 'relationship', relationTo: 'users', index: true, filterOptions: { role: { equals: 'agent' } } },
            {
              type: 'row',
              fields: [
                { name: 'kind', type: 'select',
                  options: [
                    { label: 'Recurring Hours', value: 'recurring' },
                    { label: 'Blocked Time', value: 'blocked' },
                  ],
                  defaultValue: 'recurring',
                  required: true,
                  index: true,
                  admin: { width: '50%' } },
                { name: 'timezone', type: 'text', defaultValue: 'Asia/Muscat', admin: { width: '50%' } },
              ],
            },
            { name: 'enabled', type: 'checkbox', defaultValue: true },
          ],
        },
        {
          label: 'Recurring Hours',
          admin: { condition: (data) => data?.kind === 'recurring' },
          fields: [
            { name: 'dayOfWeek', type: 'select',
              options: [
                { label: 'Sunday', value: 'sunday' },
                { label: 'Monday', value: 'monday' },
                { label: 'Tuesday', value: 'tuesday' },
                { label: 'Wednesday', value: 'wednesday' },
                { label: 'Thursday', value: 'thursday' },
                { label: 'Friday', value: 'friday' },
                { label: 'Saturday', value: 'saturday' },
              ],
              admin: { condition: (data) => data?.kind === 'recurring' } },
            {
              type: 'row',
              fields: [
                { name: 'startTime', type: 'text',
                  admin: { description: '24h time, e.g. 09:00', condition: (data) => data?.kind === 'recurring', width: '50%' } },
                { name: 'endTime', type: 'text',
                  admin: { description: '24h time, e.g. 17:00', condition: (data) => data?.kind === 'recurring', width: '50%' } },
              ],
            },
          ],
        },
        {
          label: 'Blocked Time',
          admin: { condition: (data) => data?.kind === 'blocked' },
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'blockStart', type: 'date', admin: { condition: (data) => data?.kind === 'blocked', width: '50%' } },
                { name: 'blockEnd', type: 'date', admin: { condition: (data) => data?.kind === 'blocked', width: '50%' } },
              ],
            },
            { name: 'blockReason', type: 'select',
              options: [
                { label: 'Leave', value: 'leave' },
                { label: 'Meeting', value: 'meeting' },
                { label: 'Personal', value: 'personal' },
                { label: 'Training', value: 'training' },
                { label: 'Other', value: 'other' },
              ],
              admin: { condition: (data) => data?.kind === 'blocked' } },
          ],
        },
      ],
    },
  ],
}
