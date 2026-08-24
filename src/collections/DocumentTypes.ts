import type { CollectionConfig } from 'payload'
import { isPublic, permCreate, permUpdate, deleteSuperAdminOnly } from '@/access'

export const DocumentTypes: CollectionConfig = {
  slug: 'document-types',
  admin: {
    useAsTitle: 'name',
    group: 'Catalog & Taxonomies',
  },
  access: {
    read: isPublic,
    create: permCreate('document-types'),
    update: permUpdate('document-types'),
    delete: deleteSuperAdminOnly,
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'name', type: 'text', required: true, localized: true, admin: { width: '50%' } },
        { name: 'slug', type: 'text', required: true, unique: true, index: true, admin: { width: '50%' } },
      ],
    },
    { name: 'description', type: 'textarea', localized: true },
    {
      type: 'row',
      fields: [
        {
          name: 'accessLevel',
          type: 'select',
          options: [
            { label: 'Public', value: 'public' },
            { label: 'Customer', value: 'customer' },
            { label: 'Agent', value: 'agent' },
            { label: 'Manager', value: 'manager' },
            { label: 'Admin', value: 'admin' },
            { label: 'Super Admin', value: 'super_admin' },
          ],
          defaultValue: 'admin',
          required: true,
          admin: { width: '50%' },
        },
        { name: 'sortOrder', type: 'number', defaultValue: 0, admin: { width: '50%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'required', type: 'checkbox', defaultValue: false, admin: { width: '50%' } },
        { name: 'isActive', type: 'checkbox', defaultValue: true, admin: { width: '50%' } },
      ],
    },
  ],
}
