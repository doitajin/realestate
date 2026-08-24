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
    group: 'CRM & Leads',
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
      type: 'tabs',
      tabs: [
        {
          label: 'Enquiry',
          fields: [
            {
              type: 'collapsible',
              label: 'Lead Source',
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'guestName',
                      type: 'text',
                    },
                    {
                      name: 'guestEmail',
                      type: 'email',
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'guestPhone',
                      type: 'text',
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
                  ],
                },
              ],
            },
            {
              type: 'collapsible',
              label: 'Property, Project & Message',
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'property',
                      type: 'relationship',
                      relationTo: 'properties',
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
                    {
                      name: 'project',
                      type: 'relationship',
                      relationTo: 'projects',
                      index: true,
                      admin: { width: '50%' },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'enquiryType',
                      type: 'select',
                      options: [
                        { label: 'General Inquiry', value: 'general' },
                        { label: 'Brochure Download', value: 'brochure_download' },
                        { label: 'Site Visit / Tour', value: 'site_visit' },
                        { label: 'Investment Consultation', value: 'investment_consultation' },
                      ],
                      defaultValue: 'general',
                      admin: { width: '50%' },
                    },
                    {
                      name: 'unitInterest',
                      type: 'select',
                      options: [
                        { label: 'Any / All Layouts', value: 'any' },
                        { label: '1 Bedroom', value: '1bed' },
                        { label: '2 Bedrooms', value: '2bed' },
                        { label: '3+ Bedrooms / Penthouse', value: '3bed+' },
                        { label: 'Villa / Townhouse', value: 'villa' },
                        { label: 'Full Floor / Investor Package', value: 'investment' },
                      ],
                      defaultValue: 'any',
                      admin: { width: '50%' },
                    },
                  ],
                },
                {
                  name: 'message',
                  type: 'textarea',
                  required: true,
                },
              ],
            },
          ],
        },
        {
          label: 'Assignment & Status',
          fields: [
            {
              type: 'collapsible',
              label: 'Assignment',
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'customer',
                      type: 'relationship',
                      relationTo: 'users',
                      admin: { readOnly: true },
                    },
                    {
                      name: 'assignedAgent',
                      type: 'relationship',
                      relationTo: 'users',
                      index: true,
                      filterOptions: { role: { equals: 'agent' } },
                    },
                  ],
                },
              ],
            },
            {
              type: 'collapsible',
              label: 'Status & Priority',
              fields: [
                {
                  type: 'row',
                  fields: [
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
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Internal',
          fields: [
            {
              type: 'collapsible',
              label: 'System & Notes',
              fields: [
                {
                  name: 'reference',
                  type: 'text',
                  unique: true,
                  admin: { readOnly: true },
                  access: { update: fieldInternalOnly },
                },
                {
                  name: 'internalNotes',
                  type: 'textarea',
                  access: { read: fieldInternalOnly, update: fieldInternalOnly },
                },
              ],
            },
          ],
        },
      ],
    },
  ],
}
