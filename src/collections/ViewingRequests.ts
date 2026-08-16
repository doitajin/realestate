import { CollectionConfig } from 'payload'

export const ViewingRequests: CollectionConfig = {
  slug: 'viewing-requests',
  admin: {
    useAsTitle: 'id',
  },
  access: {
    read: ({ req: { user } }) => {
      if (user?.role === 'super_admin' || user?.role === 'admin' || user?.role === 'agent') return true
      return { customer: { equals: user?.id } }
    },
    create: ({ req: { user } }) => !!user,
    update: ({ req: { user } }) => !!user && (user.role === 'super_admin' || user.role === 'admin' || user.role === 'agent'),
    delete: ({ req: { user } }) => !!user && user.role === 'super_admin',
  },
  fields: [
    {
      name: 'customer',
      type: 'relationship',
      relationTo: 'users',
      required: true,
    },
    {
      name: 'property',
      type: 'relationship',
      relationTo: 'properties',
      required: true,
    },
    {
      name: 'requestedDate',
      type: 'date',
      required: true,
    },
    {
      name: 'status',
      type: 'select',
      options: [
        { label: 'Requested', value: 'requested' },
        { label: 'Confirmed', value: 'confirmed' },
        { label: 'Rescheduled', value: 'rescheduled' },
        { label: 'Cancelled', value: 'cancelled' },
        { label: 'Completed', value: 'completed' },
      ],
      defaultValue: 'requested',
      required: true,
    },
  ],
}
