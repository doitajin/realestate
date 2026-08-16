import { CollectionConfig } from 'payload'

export const Users: CollectionConfig = {
  slug: 'users',
  auth: true,
  admin: {
    useAsTitle: 'email',
  },
  access: {
    // Only allow logged-in users to read their own profile or admins to read all
    read: ({ req: { user } }) => {
      if (!user) return false
      if (user.role === 'super_admin' || user.role === 'admin') return true
      return { id: { equals: user.id } }
    },
    // Only allow Admins to create users
    create: ({ req: { user } }) => {
      return !!user && (user.role === 'super_admin' || user.role === 'admin')
    },
    // Only allow Admins to update others, or users to update themselves
    update: ({ req: { user }, id }) => {
      if (!user) return false
      if (user.role === 'super_admin' || user.role === 'admin') return true
      return user.id === id
    },
    // Only allow Super Admins to delete
    delete: ({ req: { user } }) => {
      return !!user && user.role === 'super_admin'
    },
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'role',
      type: 'select',
      options: [
        { label: 'Super Admin', value: 'super_admin' },
        { label: 'Admin', value: 'admin' },
        { label: 'Agent', value: 'agent' },
        { label: 'Customer', value: 'customer' },
      ],
      defaultValue: 'customer',
      required: true,
    },
  ],
}
