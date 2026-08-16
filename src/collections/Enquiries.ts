import { CollectionConfig } from 'payload'

export const Enquiries: CollectionConfig = {
  slug: 'enquiries',
  admin: {
    useAsTitle: 'id',
  },
  access: {
    read: ({ req: { user } }) => {
      // Admins/Agents can see all enquiries
      if (user?.role === 'super_admin' || user?.role === 'admin' || user?.role === 'agent') return true
      // Customers can only see their own enquiries
      return { customer: { equals: user?.id } }
    },
    // Only logged-in users can submit enquiries
    create: ({ req: { user } }) => !!user,
    update: ({ req: { user } }) => !!user && (user.role === 'super_admin' || user.role === 'admin' || user.role === 'agent'),
    delete: ({ req: { user } }) => !!user && user.role === 'super_admin',
  },
  hooks: {
    beforeChange: [
      ({ req, data }) => {
        if (req.user) {
          data.customer = req.user.id
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'customer',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      admin: {
        readOnly: true,
      },
    },
    {
      name: 'property',
      type: 'relationship',
      relationTo: 'properties',
      required: true,
    },
    {
      name: 'message',
      type: 'textarea',
      required: true,
    },
    {
      name: 'status',
      type: 'select',
      options: [
        { label: 'New', value: 'new' },
        { label: 'Contacted', value: 'contacted' },
        { label: 'Qualified', value: 'qualified' },
        { label: 'Viewing Scheduled', value: 'viewing_scheduled' },
        { label: 'Converted', value: 'converted' },
        { label: 'Closed', value: 'closed' },
      ],
      defaultValue: 'new',
      required: true,
      admin: {
        readOnly: true, // Only agents/admins should change this
      },
    },
    {
      name: 'assignedAgent',
      type: 'relationship',
      relationTo: 'agents',
    },
  ],
}
