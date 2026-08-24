import type { CollectionConfig } from 'payload'
import { permUpdate, isAuthenticated, deleteSuperAdminOnly } from '@/access'

export const Favorites: CollectionConfig = {
  slug: 'favorites',
  admin: {
    useAsTitle: 'id',
    group: 'Customer Engagement',
  },
  access: {
    read: ({ req: { user } }) => {
      if (!user) return false
      if (user.role === 'super_admin' || user.role === 'admin') return true
      return { customer: { equals: user.id } }
    },
    create: isAuthenticated,
    update: permUpdate('favorites'),
    delete: isAuthenticated,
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
  ],
}
