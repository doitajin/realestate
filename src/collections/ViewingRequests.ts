import type { CollectionConfig } from 'payload'
import {
  crmWrite,
  isAuthenticated,
  deleteSuperAdminOnly,
  fieldInternalOnly,
} from '@/access'
import { collections as labels } from '@/i18n'

export const ViewingRequests: CollectionConfig = {
  slug: 'viewing-requests',
  labels: { singular: { en: labels["viewing-requests"].labels.singular.en, ar: labels["viewing-requests"].labels.singular.ar }, plural: { en: labels["viewing-requests"].labels.plural.en, ar: labels["viewing-requests"].labels.plural.ar } },
  admin: {
    useAsTitle: 'id',
    group: labels['viewing-requests'].group,
    defaultColumns: ['customer', 'property', 'requestedDate', 'status', 'assignedAgent'],
  },
  access: {
    read: ({ req: { user } }) => {
      if (!user) return false
      if (user.role === 'super_admin' || user.role === 'admin') return true
      if (user.role === 'agent') {
        return {
          or: [
            { assignedAgent: { equals: user.id } },
            { customer: { equals: user.id } },
          ],
        } as any
      }
      return { customer: { equals: user.id } }
    },
    create: isAuthenticated,
    update: crmWrite('customer'),
    delete: deleteSuperAdminOnly,
  },
  hooks: {
    beforeChange: [
      ({ req, data }) => {
        if (req.user && !data.customer) data.customer = req.user.id
        return data
      },
    ],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: { en: 'Request', ar: 'الطلب' },
          fields: [
            { name: 'customer', type: 'relationship', relationTo: 'users', required: true, admin: { readOnly: true }, label: labels['viewing-requests'].fields.customer },
            {
              type: 'row',
              fields: [
                { name: 'property', type: 'relationship', relationTo: 'properties', required: true, index: true, admin: { width: '50%' }, label: labels['viewing-requests'].fields.property,
                  filterOptions: ({ req }) => {
                    const user = req.user
                    if (!user) return true
                    if (user.role === 'super_admin' || user.role === 'admin') return true
                    if (user.role === 'agent') return { assignedAgent: { equals: user.id } }
                    return true
                  }
                },
                { name: 'assignedAgent', type: 'relationship', relationTo: 'users', index: true, filterOptions: { role: { equals: 'agent' } }, admin: { width: '50%' }, label: labels['viewing-requests'].fields.assignedAgent },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'requestedDate', type: 'date', required: true, index: true, admin: { width: '50%' }, label: labels['viewing-requests'].fields.requestedDate },
                { name: 'status', type: 'select',
                  label: labels['viewing-requests'].fields.status,
                  options: [
                    { label: { en: 'Requested', ar: 'مطلوب' }, value: 'requested' },
                    { label: { en: 'Pending Confirmation', ar: 'في انتظار التأكيد' }, value: 'pending_confirmation' },
                    { label: { en: 'Confirmed', ar: 'مؤكّد' }, value: 'confirmed' },
                    { label: { en: 'Rescheduled', ar: 'تم إعادة الجدولة' }, value: 'rescheduled' },
                    { label: { en: 'Cancelled', ar: 'ملغى' }, value: 'cancelled' },
                    { label: { en: 'Completed', ar: 'مكتمل' }, value: 'completed' },
                    { label: { en: 'No Show', ar: 'لم يحضر' }, value: 'no_show' },
                  ],
                  defaultValue: 'requested',
                  required: true,
                  index: true,
                  admin: { width: '50%' } },
              ],
            },
          ],
        },
        {
          label: { en: 'Customer', ar: 'العميل' },
          fields: [
            { name: 'customerNotes', type: 'textarea', localized: true, label: labels['viewing-requests'].fields.customerNotes },
            {
              type: 'row',
              fields: [
                { name: 'interestLevel', type: 'select',
                  label: labels['viewing-requests'].fields.interestLevel,
                  options: [
                    { label: { en: 'Very Interested', ar: 'مهتم جداً' }, value: 'very_interested' },
                    { label: { en: 'Interested', ar: 'مهتم' }, value: 'interested' },
                    { label: { en: 'Maybe', ar: 'ربما' }, value: 'maybe' },
                    { label: { en: 'Not Interested', ar: 'غير مهتم' }, value: 'not_interested' },
                  ],
                  admin: { width: '50%' } },
                { name: 'nextAction', type: 'text', localized: true, admin: { width: "50%" }, label: labels['viewing-requests'].fields.nextAction },
              ],
            },
          ],
        },
        {
          label: { en: 'Internal', ar: 'داخلي' },
          fields: [
            { name: 'reference', type: 'text', unique: true, admin: { readOnly: true }, access: { update: fieldInternalOnly }, label: labels['viewing-requests'].fields.reference },
            { name: 'customerFeedback', type: 'textarea', access: { read: fieldInternalOnly, update: fieldInternalOnly }, localized: true, label: labels['viewing-requests'].fields.customerFeedback },
            { name: 'internalNotes', type: 'textarea', access: { read: fieldInternalOnly, update: fieldInternalOnly }, localized: true, label: labels['viewing-requests'].fields.internalNotes },
          ],
        },
      ],
    },
  ],
}




