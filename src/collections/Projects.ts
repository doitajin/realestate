import { CollectionConfig } from 'payload'

export const Projects: CollectionConfig = {
  slug: 'projects',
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
      name: 'developer',
      type: 'relationship',
      relationTo: 'developers',
    },
    {
      name: 'location',
      type: 'relationship',
      relationTo: 'locations',
      required: true,
    },
  ],
}
