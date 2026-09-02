import type { CollectionConfig } from 'payload'
import { isAdminOrAgent, deleteSuperAdminOnly } from '@/access'
import { collections as labels } from '@/i18n'

const agentScopedRead = ({ req: { user } }: any) => {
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
          label: { en: 'Schedule', ar: 'الجدول' },
          fields: [
            { name: 'agent', type: 'relationship', relationTo: 'users', index: true, filterOptions: { role: { equals: 'agent' } }, label: labels['agent-availability'].fields.agent },
            {
              type: 'row',
              fields: [
                { name: 'kind', type: 'select',
                  label: labels['agent-availability'].fields.kind,
                  options: [
                    { label: { en: 'Recurring Hours', ar: 'ساعات متكررة' }, value: 'recurring' },
                    { label: { en: 'Blocked Time', ar: 'وقت محظور' }, value: 'blocked' },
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
          label: { en: 'Recurring Hours', ar: 'ساعات متكررة' },
          admin: { condition: (data) => data?.kind === 'recurring' },
          fields: [
            { name: 'dayOfWeek', type: 'select',
              label: labels['agent-availability'].fields.dayOfWeek,
              options: [
                { label: { en: 'Sunday', ar: 'الأحد' }, value: 'sunday' },
                { label: { en: 'Monday', ar: 'الإثنين' }, value: 'monday' },
                { label: { en: 'Tuesday', ar: 'الثلاثاء' }, value: 'tuesday' },
                { label: { en: 'Wednesday', ar: 'الأربعاء' }, value: 'wednesday' },
                { label: { en: 'Thursday', ar: 'الخميس' }, value: 'thursday' },
                { label: { en: 'Friday', ar: 'الجمعة' }, value: 'friday' },
                { label: { en: 'Saturday', ar: 'السبت' }, value: 'saturday' },
              ],
              admin: { condition: (data) => data?.kind === 'recurring' } },
            {
              type: 'row',
              fields: [
                { name: 'startTime', type: 'text',
                  localized: true, label: labels['agent-availability'].fields.startTime,
                  admin: { description: { en: '24h time, e.g. 09:00', ar: 'وقت بصيغة 24 ساعة، مثل: 09:00' }, condition: (data) => data?.kind === 'recurring', width: '50%' } },
                { name: 'endTime', type: 'text',
                  localized: true, label: labels['agent-availability'].fields.endTime,
                  admin: { description: { en: '24h time, e.g. 17:00', ar: 'وقت بصيغة 24 ساعة، مثل: 17:00' }, condition: (data) => data?.kind === 'recurring', width: '50%' } },
              ],
            },
          ],
        },
        {
          label: { en: 'Blocked Time', ar: 'وقت محظور' },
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
                { label: { en: 'Leave', ar: 'إجازة' }, value: 'leave' },
                { label: { en: 'Meeting', ar: 'اجتماع' }, value: 'meeting' },
                { label: { en: 'Personal', ar: 'شخصي' }, value: 'personal' },
                { label: { en: 'Training', ar: 'تدريب' }, value: 'training' },
                { label: { en: 'Other', ar: 'أخرى' }, value: 'other' },
              ],
              admin: { condition: (data) => data?.kind === 'blocked' } },
          ],
        },
      ],
    },
  ],
}



