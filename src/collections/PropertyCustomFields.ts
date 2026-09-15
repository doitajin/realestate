import type { CollectionConfig } from 'payload'
import { isPublic, permCreate, permUpdate, deleteSuperAdminOnly } from '@/access'
import { collections as labels } from '@/i18n'

export const PropertyCustomFields: CollectionConfig = {
  slug: 'property-custom-fields',
  labels: { singular: { en: labels["property-custom-fields"].labels.singular.en, ar: labels["property-custom-fields"].labels.singular.ar }, plural: { en: labels["property-custom-fields"].labels.plural.en, ar: labels["property-custom-fields"].labels.plural.ar } },
  admin: {
    useAsTitle: 'name',
    group: labels['property-custom-fields'].group,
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
          label: labels['property-custom-fields'].tabs.definition,
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'name', type: 'text', required: true, localized: true, admin: { width: '50%' }, label: labels['property-custom-fields'].fields.name },
                { name: 'key', type: 'text', required: true, unique: true, index: true,
                  admin: { width: '50%', description: labels['property-custom-fields'].descriptions['key'] }, label: labels['property-custom-fields'].fields.key },
              ],
            },
            { name: 'description', type: 'textarea', localized: true, label: labels['property-custom-fields'].fields.description },
            {
              type: 'row',
              fields: [
                { name: 'fieldType', type: 'select',
                  label: labels['property-custom-fields'].fields.fieldType,
                  options: [
                    { label: labels['property-custom-fields'].options['fieldType']['text'], value: 'text' },
                    { label: labels['property-custom-fields'].options['fieldType']['textarea'], value: 'textarea' },
                    { label: labels['property-custom-fields'].options['fieldType']['number'], value: 'number' },
                    { label: labels['property-custom-fields'].options['fieldType']['decimal'], value: 'decimal' },
                    { label: labels['property-custom-fields'].options['fieldType']['boolean'], value: 'boolean' },
                    { label: labels['property-custom-fields'].options['fieldType']['select'], value: 'select' },
                    { label: labels['property-custom-fields'].options['fieldType']['multi_select'], value: 'multi_select' },
                    { label: labels['property-custom-fields'].options['fieldType']['radio'], value: 'radio' },
                    { label: labels['property-custom-fields'].options['fieldType']['checkbox'], value: 'checkbox' },
                    { label: labels['property-custom-fields'].options['fieldType']['date'], value: 'date' },
                    { label: labels['property-custom-fields'].options['fieldType']['datetime'], value: 'datetime' },
                    { label: labels['property-custom-fields'].options['fieldType']['time'], value: 'time' },
                    { label: labels['property-custom-fields'].options['fieldType']['url'], value: 'url' },
                    { label: labels['property-custom-fields'].options['fieldType']['email'], value: 'email' },
                    { label: labels['property-custom-fields'].options['fieldType']['phone'], value: 'phone' },
                    { label: labels['property-custom-fields'].options['fieldType']['measurement'], value: 'measurement' },
                    { label: labels['property-custom-fields'].options['fieldType']['image'], value: 'image' },
                    { label: labels['property-custom-fields'].options['fieldType']['file'], value: 'file' },
                  ],
                  defaultValue: 'text',
                  admin: { width: '50%' } },
                { name: 'status', type: 'select',
                  label: labels['property-custom-fields'].fields.status,
                  options: [
                    { label: labels['property-custom-fields'].options['status']['active'], value: 'active' },
                    { label: labels['property-custom-fields'].options['status']['inactive'], value: 'inactive' },
                  ],
                  defaultValue: 'active',
                  required: true,
                  admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'required', type: 'checkbox', defaultValue: false, admin: { width: '50%' }, label: labels['property-custom-fields'].fields.required },
                { name: 'sortOrder', type: 'number', defaultValue: 0, admin: { width: '50%' }, label: labels['property-custom-fields'].fields.sortOrder },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'defaultValue', type: 'text', localized: true, admin: { width: '50%' }, label: labels['property-custom-fields'].fields.defaultValue },
                { name: 'placeholder', type: 'text', localized: true, admin: { width: '50%' }, label: labels['property-custom-fields'].fields.placeholder },
              ],
            },
            { name: 'helpText', type: 'text', localized: true, label: labels['property-custom-fields'].fields.helpText },
            { name: 'unit', type: 'text', localized: true, admin: { description: labels['property-custom-fields'].descriptions['unit'] }, label: labels['property-custom-fields'].fields.unit },
            { name: 'visibility', type: 'select',
              label: labels['property-custom-fields'].fields.visibility,
              options: [
                { label: labels['property-custom-fields'].options['visibility']['public'], value: 'public' },
                { label: labels['property-custom-fields'].options['visibility']['agent'], value: 'agent' },
                { label: labels['property-custom-fields'].options['visibility']['internal'], value: 'internal' },
              ],
              defaultValue: 'agent' },
          ],
        },
        {
          label: labels['property-custom-fields'].tabs.optionsRules,
          fields: [
            { name: 'options', type: 'array',
              label: labels['property-custom-fields'].tabs.options,
              admin: { description: labels['property-custom-fields'].descriptions['options'] },
              fields: [
                { name: 'label', type: 'text', required: true, localized: true, label: labels['property-custom-fields'].fields['options.label'] },
                { name: 'value', type: 'text', required: true, label: labels['property-custom-fields'].fields['options.value'] },
              ] },
            { name: 'validationRules', type: 'json',
              label: labels['property-custom-fields'].fields['validationRules'],
              admin: { description: labels['property-custom-fields'].descriptions['validationRules'] } },
            { name: 'propertyTypes', type: 'relationship', relationTo: 'property-types', hasMany: true,
              label: labels['property-custom-fields'].fields.key,
              admin: { description: labels['property-custom-fields'].descriptions['propertyTypes'] } },
          ],
        },
      ],
    },
  ],
}
