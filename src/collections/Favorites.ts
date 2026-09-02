import type { CollectionConfig } from 'payload'
import { ownWrite, isAuthenticated } from '@/access'
import { collections as labels } from '@/i18n'

export const Favorites: CollectionConfig = {
  slug: 'favorites',
  labels: { singular: { en: labels["favorites"].labels.singular.en, ar: labels["favorites"].labels.singular.ar }, plural: { en: labels["favorites"].labels.plural.en, ar: labels["favorites"].labels.plural.ar } },
  admin: {
    useAsTitle: 'id',
    group: labels['favorites'].group,
  },
  access: {
    read: ({ req: { user } }) => {
      if (!user) return false
      if (user.role === 'super_admin' || user.role === 'admin') return true
      return { customer: { equals: user.id } }
    },
    create: isAuthenticated,
    update: ownWrite('customer'),
    delete: ownWrite('customer'),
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
      label: labels['favorites'].fields.customer,
    },
    {
      name: 'property',
      type: 'relationship',
      relationTo: 'properties',
      required: true,
      index: true,
      label: labels['favorites'].fields.property,
    },
  ],
}
