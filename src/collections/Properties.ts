import { CollectionConfig } from 'payload'

export const Properties: CollectionConfig = {
  slug: 'properties',
  admin: {
    useAsTitle: 'title',
  },
  access: {
    read: ({ req: { user } }) => {
      // Admins/Agents can see everything
      if (user?.role === 'super_admin' || user?.role === 'admin' || user?.role === 'agent') return true
      // Customers/Public can only see published properties
      return { status: { equals: 'published' } }
    },
    create: ({ req: { user } }) => {
      // Admins and Agents can create properties
      return !!user && (user.role === 'super_admin' || user.role === 'admin' || user.role === 'agent')
    },
    update: ({ req: { user }, data }) => {
      // Admins can update anything
      if (user?.role === 'super_admin' || user?.role === 'admin') return true
      // Agents can only update their assigned properties
      return { assignedAgent: { equals: user?.id } }
    },
    delete: ({ req: { user } }) => {
      // Only Super Admins can delete
      return !!user && user.role === 'super_admin'
    },
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
    },
    {
      name: 'status',
      type: 'select',
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Pending Review', value: 'pending_review' },
        { label: 'Approved', value: 'approved' },
        { label: 'Published', value: 'published' },
        { label: 'Sold/Rented', value: 'sold_rented' },
      ],
      defaultValue: 'draft',
      required: true,
    },
    {
      name: 'price',
      type: 'number',
      required: true,
    },
    {
      name: 'bedrooms',
      type: 'number',
    },
    {
      name: 'bathrooms',
      type: 'number',
    },
    {
      name: 'area',
      type: 'number',
    },
    {
      name: 'propertyType',
      type: 'relationship',
      relationTo: 'property-types',
      required: true,
    },
    {
      name: 'location',
      type: 'relationship',
      relationTo: 'locations',
      required: true,
    },
    {
      name: 'assignedAgent',
      type: 'relationship',
      relationTo: 'agents',
    },
    {
      name: 'media',
      type: 'upload',
      relationTo: 'media',
      hasMany: true,
    },
    {
      name: 'amenities',
      type: 'relationship',
      relationTo: 'amenities',
      hasMany: true,
    },
  ],
}
