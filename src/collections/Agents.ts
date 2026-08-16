import { CollectionConfig } from 'payload'

export const Agents: CollectionConfig = {
  slug: 'agents',
  admin: {
    useAsTitle: 'name',
  },
  access: {
    read: () => true, // Everyone can view agents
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
      name: 'licenseNumber',
      type: 'text',
    },
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      // Access control will ensure only users with role 'agent' are selected
    },
    {
      name: 'photo',
      type: 'upload',
      relationTo: 'media',
    },
  ],
}
