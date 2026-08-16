import { CollectionConfig } from 'payload'

export const Developers: CollectionConfig = {
  slug: 'developers',
  admin: {
    useAsTitle: 'name',
  },
  access: {
    read: () => true,
    create: ({ req: { user } }) => !!user && (user.role === 'super_admin' || user.role === 'admin'),
    update: ({ req: { user } }) => !!user && (user.role === 'super_admin' || user.role === 'admin'),
    delete: ({ req: { user } }) => !!user && user.role === 'super_admin',
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'logo',
      type: 'upload',
      relationTo: 'media',
    },
  ],
}
