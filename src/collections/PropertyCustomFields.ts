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
          label: { en: 'Definition', ar: 'التعريف' },
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'name', type: 'text', required: true, localized: true, admin: { width: '50%' }, label: labels['property-custom-fields'].fields.name },
                { name: 'key', type: 'text', required: true, unique: true, index: true,
                  admin: { width: '50%', description: { en: 'Stable machine key used in the property customFieldValues JSON (e.g. ceiling_height).', ar: 'مفتاح آلي ثابت يُستخدم في JSON لحقول العقار المخصصة (مثال: ceiling_height).' } }, label: labels['property-custom-fields'].fields.key },
              ],
            },
            { name: 'description', type: 'textarea', localized: true, label: labels['property-custom-fields'].fields.description },
            {
              type: 'row',
              fields: [
                { name: 'fieldType', type: 'select',
                  label: labels['property-custom-fields'].fields.fieldType,
                  options: [
                    { label: { en: 'Text', ar: 'نص' }, value: 'text' },
                    { label: { en: 'Textarea', ar: 'منطقة نص' }, value: 'textarea' },
                    { label: { en: 'Number', ar: 'رقم' }, value: 'number' },
                    { label: { en: 'Decimal', ar: 'عشري' }, value: 'decimal' },
                    { label: { en: 'Boolean', ar: 'منطقي' }, value: 'boolean' },
                    { label: { en: 'Select', ar: 'اختيار' }, value: 'select' },
                    { label: { en: 'Multi Select', ar: 'اختيار متعدد' }, value: 'multi_select' },
                    { label: { en: 'Radio', ar: 'زر راديو' }, value: 'radio' },
                    { label: { en: 'Checkbox', ar: 'مربع اختيار' }, value: 'checkbox' },
                    { label: { en: 'Date', ar: 'تاريخ' }, value: 'date' },
                    { label: { en: 'Date/Time', ar: 'تاريخ/وقت' }, value: 'datetime' },
                    { label: { en: 'Time', ar: 'وقت' }, value: 'time' },
                    { label: { en: 'URL', ar: 'رابط' }, value: 'url' },
                    { label: { en: 'Email', ar: 'بريد إلكتروني' }, value: 'email' },
                    { label: { en: 'Phone', ar: 'هاتف' }, value: 'phone' },
                    { label: { en: 'Measurement', ar: 'قياس' }, value: 'measurement' },
                    { label: { en: 'Image', ar: 'صورة' }, value: 'image' },
                    { label: { en: 'File', ar: 'ملف' }, value: 'file' },
                  ],
                  defaultValue: 'text',
                  admin: { width: '50%' } },
                { name: 'status', type: 'select',
                  label: labels['property-custom-fields'].fields.status,
                  options: [
                    { label: { en: 'Active', ar: 'نشط' }, value: 'active' },
                    { label: { en: 'Inactive', ar: 'غير نشط' }, value: 'inactive' },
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
                { name: 'defaultValue', type: 'text', admin: { width: '50%' }, label: labels['property-custom-fields'].fields.defaultValue },
                { name: 'placeholder', type: 'text', admin: { width: '50%' }, label: labels['property-custom-fields'].fields.placeholder },
              ],
            },
            { name: 'helpText', type: 'text', localized: true, label: labels['property-custom-fields'].fields.helpText },
            { name: 'unit', type: 'text', admin: { description: { en: 'Display unit, e.g. m, sqm, OMR.', ar: 'وحدة العرض، مثل: م، م²، ر.ع.' } }, label: labels['property-custom-fields'].fields.unit },
            { name: 'visibility', type: 'select',
              label: labels['property-custom-fields'].fields.visibility,
              options: [
                { label: { en: 'Public', ar: 'عام' }, value: 'public' },
                { label: { en: 'Agent', ar: 'وكيل' }, value: 'agent' },
                { label: { en: 'Internal', ar: 'داخلي' }, value: 'internal' },
              ],
              defaultValue: 'agent' },
          ],
        },
        {
          label: { en: 'Options & Rules', ar: 'الخيارات والقواعد' },
          fields: [
            { name: 'options', type: 'array',
              label: { en: 'Options', ar: 'الخيارات' },
              admin: { description: { en: 'For select / multi_select / radio field types.', ar: 'لأنواع الحقول: اختيار / اختيار متعدد / زر راديو.' } },
              fields: [
                { name: 'label', type: 'text', required: true, label: { en: 'Label', ar: 'التسمية' } },
                { name: 'value', type: 'text', required: true, label: { en: 'Value', ar: 'القيمة' } },
              ] },
            { name: 'validationRules', type: 'json',
              label: { en: 'Validation rules', ar: 'قواعد التحقق' },
              admin: { description: { en: 'Optional rule object, e.g. { "min": 0, "max": 100, "pattern": "..." }.', ar: 'كائن قواعد اختياري، مثل: { "min": 0, "max": 100, "pattern": "..." }.' } } },
            { name: 'propertyTypes', type: 'relationship', relationTo: 'property-types', hasMany: true,
              label: labels['property-custom-fields'].fields.key,
              admin: { description: { en: 'Restrict this custom field to specific property types.', ar: 'تقييد هذا الحقل المخصص لأنواع عقارات معينة.' } } },
          ],
        },
      ],
    },
  ],
}
