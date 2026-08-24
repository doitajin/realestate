import type { CollectionConfig } from 'payload'
import { isPublic, permCreate, permUpdate, deleteSuperAdminOnly } from '@/access'

export const PropertyCustomFields: CollectionConfig = {
  slug: 'property-custom-fields',
  admin: {
    useAsTitle: 'name',
    group: 'Catalog & Taxonomies',
  },
  access: {
    read: isPublic,
    create: permCreate('property-custom-fields'),
    update: permUpdate('property-custom-fields'),
    delete: deleteSuperAdminOnly,
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Definition',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'name', type: 'text', required: true, localized: true, admin: { width: '50%' } },
                { name: 'key', type: 'text', required: true, unique: true, index: true,
                  admin: { width: '50%', description: 'Stable machine key used in the property customFieldValues JSON (e.g. ceiling_height).' } },
              ],
            },
            { name: 'description', type: 'textarea', localized: true },
            {
              type: 'row',
              fields: [
                { name: 'fieldType', type: 'select',
                  required: true,
                  options: [
                    { label: 'Text', value: 'text' },
                    { label: 'Textarea', value: 'textarea' },
                    { label: 'Number', value: 'number' },
                    { label: 'Decimal', value: 'decimal' },
                    { label: 'Boolean', value: 'boolean' },
                    { label: 'Select', value: 'select' },
                    { label: 'Multi Select', value: 'multi_select' },
                    { label: 'Radio', value: 'radio' },
                    { label: 'Checkbox', value: 'checkbox' },
                    { label: 'Date', value: 'date' },
                    { label: 'Date/Time', value: 'datetime' },
                    { label: 'Time', value: 'time' },
                    { label: 'URL', value: 'url' },
                    { label: 'Email', value: 'email' },
                    { label: 'Phone', value: 'phone' },
                    { label: 'Measurement', value: 'measurement' },
                    { label: 'Image', value: 'image' },
                    { label: 'File', value: 'file' },
                  ],
                  defaultValue: 'text',
                  admin: { width: '50%' } },
                { name: 'status', type: 'select',
                  options: [
                    { label: 'Active', value: 'active' },
                    { label: 'Inactive', value: 'inactive' },
                  ],
                  defaultValue: 'active',
                  required: true,
                  admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'required', type: 'checkbox', defaultValue: false, admin: { width: '50%' } },
                { name: 'sortOrder', type: 'number', defaultValue: 0, admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'defaultValue', type: 'text', admin: { width: '50%' } },
                { name: 'placeholder', type: 'text', admin: { width: '50%' } },
              ],
            },
            { name: 'helpText', type: 'text', localized: true },
            { name: 'unit', type: 'text', admin: { description: 'Display unit, e.g. m, sqm, OMR.' } },
            { name: 'visibility', type: 'select',
              options: [
                { label: 'Public', value: 'public' },
                { label: 'Agent', value: 'agent' },
                { label: 'Internal', value: 'internal' },
              ],
              defaultValue: 'agent' },
          ],
        },
        {
          label: 'Options & Rules',
          fields: [
            { name: 'options', type: 'array',
              admin: { description: 'For select / multi_select / radio field types.' },
              fields: [
                { name: 'label', type: 'text', required: true },
                { name: 'value', type: 'text', required: true },
              ] },
            { name: 'validationRules', type: 'json',
              admin: { description: 'Optional rule object, e.g. { "min": 0, "max": 100, "pattern": "..." }.' } },
            { name: 'propertyTypes', type: 'relationship', relationTo: 'property-types', hasMany: true,
              admin: { description: 'Restrict this custom field to specific property types.' } },
          ],
        },
      ],
    },
  ],
}
