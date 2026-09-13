import type { CollectionConfig } from 'payload'
import { deleteSuperAdminOnly } from '@/access'
import { collections as labels } from '@/i18n'

const agentScopedRead = ({ req: { user } }: any) => {
  if (!user) return false
  if (user.role === 'super_admin' || user.role === 'admin') return true
  if (user.role === 'agent') return { agent: { equals: user.id } }
  return false
}

/**
 * Create must return a boolean (a WHERE fragment is ignored on create), so
 * ownership is verified by inspecting the `agent` relationship being written.
 * Agents may only create their own availability rows; supplying another
 * agent's id is rejected. Admins/super_admins may create for anyone.
 */
const agentScopedCreate = async ({ req: { user }, data }: any) => {
  if (!user) return false
  if (user.role === 'super_admin' || user.role === 'admin') return true
  if (user.role !== 'agent') return false
  const agentId = data?.agent
  if (agentId === undefined || agentId === null) return true
  return String(agentId) === String(user.id)
}

const agentScopedWrite = ({ req: { user } }: any) => {
  if (!user) return false
  if (user.role === 'super_admin' || user.role === 'admin') return true
  if (user.role === 'agent') return { agent: { equals: user.id } }
  return false
}

export const AgentAvailability: CollectionConfig = {
  slug: 'agent-availability',
  labels: { singular: { en: labels["agent-availability"].labels.singular.en, ar: labels["agent-availability"].labels.singular.ar }, plural: { en: labels["agent-availability"].labels.plural.en, ar: labels["agent-availability"].labels.plural.ar } },
  admin: {
    useAsTitle: 'agent',
    group: labels['agent-availability'].group,
    defaultColumns: ['agent', 'kind', 'dayOfWeek', 'startTime', 'enabled'],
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
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: labels['agent-availability'].tabs.schedule,
          fields: [
            { name: 'agent', type: 'relationship', relationTo: 'users', index: true, filterOptions: { role: { equals: 'agent' } }, label: labels['agent-availability'].fields.agent },
            {
              type: 'row',
              fields: [
                { name: 'kind', type: 'select',
                  label: labels['agent-availability'].fields.kind,
                  options: [
                    { label: labels['agent-availability'].options['kind']['recurring'], value: 'recurring' },
                    { label: labels['agent-availability'].options['kind']['blocked'], value: 'blocked' },
                  ],
                  defaultValue: 'recurring',
                  required: true,
                  index: true,
                  admin: { width: '50%' } },
                { name: 'timezone', type: 'text', defaultValue: 'Asia/Muscat', localized: true, admin: { width: "50%" }, label: labels['agent-availability'].fields.timezone },
              ],
            },
            { name: 'enabled', type: 'checkbox', defaultValue: true, label: labels['agent-availability'].fields.enabled },
          ],
        },
        {
          label: labels['agent-availability'].tabs.recurringHours,
          admin: { condition: (data) => data?.kind === 'recurring' },
          fields: [
            { name: 'dayOfWeek', type: 'select',
              label: labels['agent-availability'].fields.dayOfWeek,
              options: [
                { label: labels['agent-availability'].options['dayOfWeek']['sunday'], value: 'sunday' },
                { label: labels['agent-availability'].options['dayOfWeek']['monday'], value: 'monday' },
                { label: labels['agent-availability'].options['dayOfWeek']['tuesday'], value: 'tuesday' },
                { label: labels['agent-availability'].options['dayOfWeek']['wednesday'], value: 'wednesday' },
                { label: labels['agent-availability'].options['dayOfWeek']['thursday'], value: 'thursday' },
                { label: labels['agent-availability'].options['dayOfWeek']['friday'], value: 'friday' },
                { label: labels['agent-availability'].options['dayOfWeek']['saturday'], value: 'saturday' },
              ],
              admin: { condition: (data) => data?.kind === 'recurring' } },
            {
              type: 'row',
              fields: [
                { name: 'startTime', type: 'text',
                  localized: true, label: labels['agent-availability'].fields.startTime,
                  admin: { description: labels['agent-availability'].descriptions['startTime'], condition: (data) => data?.kind === 'recurring', width: '50%' } },
                { name: 'endTime', type: 'text',
                  localized: true, label: labels['agent-availability'].fields.endTime,
                  admin: { description: labels['agent-availability'].descriptions['endTime'], condition: (data) => data?.kind === 'recurring', width: '50%' } },
              ],
            },
          ],
        },
        {
          label: labels['agent-availability'].tabs.blockedTime,
          admin: { condition: (data) => data?.kind === 'blocked' },
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'blockStart', type: 'date', label: labels['agent-availability'].fields.blockStart, admin: { condition: (data) => data?.kind === 'blocked', width: '50%' } },
                { name: 'blockEnd', type: 'date', label: labels['agent-availability'].fields.blockEnd, admin: { condition: (data) => data?.kind === 'blocked', width: '50%' } },
              ],
            },
            { name: 'blockReason', type: 'select',
              label: labels['agent-availability'].fields.blockReason,
              options: [
                { label: labels['agent-availability'].options['blockReason']['leave'], value: 'leave' },
                { label: labels['agent-availability'].options['blockReason']['meeting'], value: 'meeting' },
                { label: labels['agent-availability'].options['blockReason']['personal'], value: 'personal' },
                { label: labels['agent-availability'].options['blockReason']['training'], value: 'training' },
                { label: labels['agent-availability'].options['blockReason']['other'], value: 'other' },
              ],
              admin: { condition: (data) => data?.kind === 'blocked' } },
          ],
        },
      ],
    },
  ],
}



