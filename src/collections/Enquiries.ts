import type { CollectionConfig } from 'payload'
import {
  permUpdate,
  deleteSuperAdminOnly,
  fieldInternalOnly,
  fieldWriteAdminOrAgent,
} from '@/access'

export const Enquiries: CollectionConfig = {
  slug: 'enquiries',
  admin: {
    useAsTitle: 'id',
    group: 'CRM',
    defaultColumns: ['customer', 'property', 'status', 'assignedAgent', 'createdAt'],
  },
  access: {
    read: ({ req: { user } }) => {
      if (!user) return false
      if (user.role === 'super_admin' || user.role === 'admin') return true
      // Agents see only leads assigned to them (data isolation, spec §38).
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
    create: () => true,
    update: permUpdate('enquiries'),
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
      admin: { readOnly: true },
    },
    {
      name: 'guestName',
      type: 'text',
    },
    {
      name: 'guestEmail',
      type: 'email',
    },
    {
      name: 'guestPhone',
      type: 'text',
    },
    {
      name: 'property',
      type: 'relationship',
      relationTo: 'properties',
      required: true,
    },
    {
      name: 'project',
      type: 'relationship',
      relationTo: 'projects',
    },
    {
      name: 'message',
      type: 'textarea',
      required: true,
    },
    {
      name: 'preferredContactMethod',
      type: 'select',
      options: [
        { label: 'Email', value: 'email' },
        { label: 'Phone', value: 'phone' },
        { label: 'WhatsApp', value: 'whatsapp' },
      ],
      defaultValue: 'email',
    },
    {
      name: 'status',
      type: 'select',
      options: [
        { label: 'New', value: 'new' },
        { label: 'Contacted', value: 'contacted' },
        { label: 'Qualified', value: 'qualified' },
        { label: 'Viewing Requested', value: 'viewing_requested' },
        { label: 'Viewing Scheduled', value: 'viewing_scheduled' },
        { label: 'Negotiating', value: 'negotiating' },
        { label: 'Converted', value: 'converted' },
        { label: 'Lost', value: 'lost' },
      ],
      defaultValue: 'new',
      required: true,
      index: true,
      access: { update: fieldWriteAdminOrAgent },
    },
    {
      name: 'priority',
      type: 'select',
      options: [
        { label: 'Low', value: 'low' },
        { label: 'Normal', value: 'normal' },
        { label: 'High', value: 'high' },
        { label: 'Urgent', value: 'urgent' },
      ],
      defaultValue: 'normal',
    },
    {
      name: 'assignedAgent',
      type: 'relationship',
      relationTo: 'users',
      index: true,
      filterOptions: { role: { equals: 'agent' } },
    },
    {
      name: 'internalNotes',
      type: 'textarea',
      access: { read: fieldInternalOnly, update: fieldInternalOnly },
    },
  ],
}
