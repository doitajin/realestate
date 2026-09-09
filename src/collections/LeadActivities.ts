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
 * "allowed" and never scopes the new row. Row ownership for new activities is
 * enforced by the `/api/agent/activities` handler; `agent` is stamped by the
 * beforeChange hook below.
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
            { label: { en: 'Call', ar: 'مكالمة' }, value: 'call' },
            { label: { en: 'WhatsApp', ar: 'واتساب' }, value: 'whatsapp' },
            { label: { en: 'Email', ar: 'بريد إلكتروني' }, value: 'email' },
            { label: { en: 'Meeting', ar: 'اجتماع' }, value: 'meeting' },
            { label: { en: 'Note', ar: 'ملاحظة' }, value: 'note' },
            { label: { en: 'Viewing', ar: 'معاينة' }, value: 'viewing' },
            { label: { en: 'Follow-up', ar: 'متابعة' }, value: 'follow_up' },
            { label: { en: 'Status Change', ar: 'تغيير الحالة' }, value: 'status_change' },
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
            { label: { en: 'Answered', ar: 'تم الرد' }, value: 'answered' },
            { label: { en: 'No Answer', ar: 'لا يوجد رد' }, value: 'no_answer' },
            { label: { en: 'Busy', ar: 'مشغول' }, value: 'busy' },
            { label: { en: 'Interested', ar: 'مهتم' }, value: 'interested' },
            { label: { en: 'Not Interested', ar: 'غير مهتم' }, value: 'not_interested' },
            { label: { en: 'Call Back', ar: 'إعادة الاتصال' }, value: 'call_back' },
          ],
          admin: { width: '50%' } },
        { name: 'durationMinutes', type: 'number', min: 0, admin: { width: '50%' }, label: labels['lead-activities'].fields.durationMinutes },
      ],
    },
    { name: 'nextAction', type: 'text', localized: true, label: labels['lead-activities'].fields.nextAction },
  ],
}



