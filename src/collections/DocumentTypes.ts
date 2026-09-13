import type { CollectionConfig } from 'payload'
import { isPublic, permCreate, permUpdate, deleteSuperAdminOnly } from '@/access'
import { collections as labels } from '@/i18n'

export const DocumentTypes: CollectionConfig = {
  slug: 'document-types',
  labels: { singular: { en: labels["document-types"].labels.singular.en, ar: labels["document-types"].labels.singular.ar }, plural: { en: labels["document-types"].labels.plural.en, ar: labels["document-types"].labels.plural.ar } },
  admin: {
    useAsTitle: 'name',
    group: labels['document-types'].group,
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
        { name: 'name', type: 'text', required: true, localized: true, admin: { width: '50%' }, label: labels['document-types'].fields.name },
        { name: 'slug', type: 'text', required: true, unique: true, index: true, admin: { width: '50%' }, label: labels['document-types'].fields.slug },
      ],
    },
    { name: 'description', type: 'textarea', localized: true, label: labels['document-types'].fields.description },
    {
      type: 'row',
      fields: [
        {
          name: 'accessLevel',
          type: 'select',
          label: labels['document-types'].fields.accessLevel,
          options: [
            { label: labels['document-types'].options['accessLevel']['public'], value: 'public' },
            { label: labels['document-types'].options['accessLevel']['customer'], value: 'customer' },
            { label: labels['document-types'].options['accessLevel']['agent'], value: 'agent' },
            { label: labels['document-types'].options['accessLevel']['manager'], value: 'manager' },
            { label: labels['document-types'].options['accessLevel']['admin'], value: 'admin' },
            { label: labels['document-types'].options['accessLevel']['super_admin'], value: 'super_admin' },
          ],
          defaultValue: 'admin',
          required: true,
          admin: { width: '50%' },
        },
        { name: 'sortOrder', type: 'number', defaultValue: 0, admin: { width: '50%' }, label: labels['document-types'].fields.sortOrder },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'required', type: 'checkbox', defaultValue: false, admin: { width: '50%' }, label: labels['document-types'].fields.required },
        { name: 'isActive', type: 'checkbox', defaultValue: true, admin: { width: '50%' }, label: labels['document-types'].fields.isActive },
      ],
    },
  ],
}
