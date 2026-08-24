import type { CollectionConfig } from 'payload'
import {
  permUpdate,
  isAuthenticated,
  deleteSuperAdminOnly,
  fieldInternalOnly,
} from '@/access'

export const ViewingRequests: CollectionConfig = {
  slug: 'viewing-requests',
  admin: {
    useAsTitle: 'id',
    group: 'CRM & Leads',
    defaultColumns: ['customer', 'property', 'requestedDate', 'status', 'assignedAgent'],
  },
  access: {
    read: ({ req: { user } }) => {
      if (!user) return false
      if (user.role === 'super_admin' || user.role === 'admin') return true
      // Agents see only viewings assigned to them (data isolation, spec §38).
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
    update: permUpdate('viewings'),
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
          label: 'Request',
          fields: [
            { name: 'customer', type: 'relationship', relationTo: 'users', required: true, admin: { readOnly: true } },
            {
              type: 'row',
              fields: [
                {
                  name: 'property',
                  type: 'relationship',
                  relationTo: 'properties',
                  required: true,
                  index: true,
                  admin: { width: '50%' },
                  filterOptions: ({ req }) => {
                    const user = req.user
                    if (!user) return true
                    if (user.role === 'super_admin' || user.role === 'admin') return true
                    return {
                      assignedAgent: { equals: user.id }
                    }
                  }
                },
                { name: 'assignedAgent', type: 'relationship', relationTo: 'users', index: true, filterOptions: { role: { equals: 'agent' } }, admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'requestedDate', type: 'date', required: true, index: true, admin: { width: '50%' } },
                { name: 'status', type: 'select',
                  options: [
                    { label: 'Requested', value: 'requested' },
                    { label: 'Pending Confirmation', value: 'pending_confirmation' },
                    { label: 'Confirmed', value: 'confirmed' },
                    { label: 'Rescheduled', value: 'rescheduled' },
                    { label: 'Cancelled', value: 'cancelled' },
                    { label: 'Completed', value: 'completed' },
                    { label: 'No Show', value: 'no_show' },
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
          label: 'Customer',
          fields: [
            { name: 'customerNotes', type: 'textarea' },
            {
              type: 'row',
              fields: [
                { name: 'interestLevel', type: 'select',
                  options: [
                    { label: 'Very Interested', value: 'very_interested' },
                    { label: 'Interested', value: 'interested' },
                    { label: 'Maybe', value: 'maybe' },
                    { label: 'Not Interested', value: 'not_interested' },
                  ],
                  admin: { width: '50%' } },
                { name: 'nextAction', type: 'text', admin: { width: '50%' } },
              ],
            },
          ],
        },
        {
          label: 'Internal',
          fields: [
            { name: 'reference', type: 'text', unique: true, admin: { readOnly: true }, access: { update: fieldInternalOnly } },
            { name: 'customerFeedback', type: 'textarea', access: { read: fieldInternalOnly, update: fieldInternalOnly } },
            { name: 'internalNotes', type: 'textarea', access: { read: fieldInternalOnly, update: fieldInternalOnly } },
          ],
        },
      ],
    },
  ],
}
