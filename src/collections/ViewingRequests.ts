import type { CollectionConfig } from 'payload'
import {
  isAdminOrAgent,
  isAdmin,
  isAuthenticated,
  deleteSuperAdminOnly,
  fieldInternalOnly,
} from '@/access'

export const ViewingRequests: CollectionConfig = {
  slug: 'viewing-requests',
  admin: {
    useAsTitle: 'id',
    group: 'CRM',
    defaultColumns: ['customer', 'property', 'requestedDate', 'status', 'assignedAgent'],
  },
  access: {
    read: ({ req: { user } }) => {
      if (!user) return false
      if (user.role === 'super_admin' || user.role === 'admin' || user.role === 'agent') return true
      return { customer: { equals: user.id } }
    },
    create: isAuthenticated,
    update: isAdminOrAgent,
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
      name: 'reference',
      type: 'text',
      unique: true,
      admin: { readOnly: true },
      access: { update: fieldInternalOnly },
    },
    {
      name: 'customer',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      admin: { readOnly: true },
    },
    {
      name: 'property',
      type: 'relationship',
      relationTo: 'properties',
      required: true,
      index: true,
    },
    {
      name: 'assignedAgent',
      type: 'relationship',
      relationTo: 'users',
      index: true,
      filterOptions: { role: { equals: 'agent' } },
    },
    {
      name: 'requestedDate',
      type: 'date',
      required: true,
      index: true,
    },
    {
      name: 'status',
      type: 'select',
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
    },
    {
      name: 'customerNotes',
      type: 'textarea',
    },
    {
      name: 'internalNotes',
      type: 'textarea',
      access: { read: fieldInternalOnly, update: fieldInternalOnly },
    },
  ],
}
