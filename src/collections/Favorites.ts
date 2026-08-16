import { CollectionConfig } from 'payload'

export const Favorites: CollectionConfig = {
  slug: 'favorites',
  admin: {
    useAsTitle: 'id',
  },
  access: {
    read: ({ req: { user } }) => {
      // Admins can see all, customers only their own
      if (user?.role === 'super_admin' || user?.role === 'admin') return true
      return { customer: { equals: user?.id } }
    },
    create: ({ req: { user } }) => !!user,
    update: ({ req: { user } }) => !!user && (user.role === 'super_admin' || user.role === 'admin'),
    delete: ({ req: { user } }) => !!user,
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
  ],
}
