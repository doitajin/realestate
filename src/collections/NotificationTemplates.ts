import type { CollectionConfig } from 'payload'
import { isAdmin, isSuperAdmin, deleteSuperAdminOnly } from '@/access'
import { collections as labels } from '@/i18n'

export const NotificationTemplates: CollectionConfig = {
  slug: 'notification-templates',
  labels: { singular: { en: labels["notification-templates"].labels.singular.en, ar: labels["notification-templates"].labels.singular.ar }, plural: { en: labels["notification-templates"].labels.plural.en, ar: labels["notification-templates"].labels.plural.ar } },
  admin: {
    useAsTitle: 'name',
    group: labels['notification-templates'].group,
    defaultColumns: ['key', 'channel', 'category', 'enabled', 'updatedAt'],
  },
  access: {
    read: ({ req: { user } }) =>
      !!user && (user.role === 'super_admin' || user.role === 'admin'),
    create: ({ req: { user } }) => user?.role === 'super_admin',
    update: ({ req: { user } }) => user?.role === 'super_admin',
    delete: deleteSuperAdminOnly,
  },
  fields: [
    {
      name: 'key',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      label: labels['notification-templates'].fields.key,
      admin: { description: { en: 'Stable machine key used by the system to resolve this template (e.g. enquiry_received).', ar: 'مفتاح آلي ثابت يستخدمه النظام لاستدعاء هذا القالب (مثال: enquiry_received).' } },
    },
    {
      name: 'name',
      type: 'text',
      required: true,
      label: labels['notification-templates'].fields.name,
    },
    {
      name: 'category',
      type: 'select',
      label: labels['notification-templates'].fields.category,
      options: [
        { label: { en: 'Enquiry', ar: 'استفسار' }, value: 'enquiry' },
        { label: { en: 'Viewing', ar: 'معاينة' }, value: 'viewing' },
        { label: { en: 'Property', ar: 'عقار' }, value: 'property' },
        { label: { en: 'Lead', ar: 'عميل محتمل' }, value: 'lead' },
        { label: { en: 'Account', ar: 'حساب' }, value: 'account' },
        { label: { en: 'System', ar: 'نظام' }, value: 'system' },
      ],
      defaultValue: 'system',
    },
    {
      name: 'channel',
      type: 'select',
      label: labels['notification-templates'].fields.channel,
      options: [
        { label: { en: 'In-app only', ar: 'داخل التطبيق فقط' }, value: 'in_app' },
        { label: { en: 'Email only', ar: 'البريد الإلكتروني فقط' }, value: 'email' },
        { label: { en: 'Email + In-app', ar: 'البريد الإلكتروني وداخل التطبيق' }, value: 'both' },
      ],
      defaultValue: 'both',
    },
    {
      name: 'enabled',
      type: 'checkbox',
      defaultValue: true,
      index: true,
      label: labels['notification-templates'].fields.enabled,
    },
    {
      name: 'subject',
      type: 'text',
      label: labels['notification-templates'].fields.subject,
      admin: { description: { en: 'Supports {{variable}} tokens, e.g. "New enquiry from {{customerName}}".', ar: 'يدعم متغيرات {{variable}}، مثل: "استفسار جديد من {{customerName}}".' } },
    },
    {
      name: 'body',
      type: 'textarea',
      required: true,
      label: labels['notification-templates'].fields.body,
      admin: { description: { en: 'Template body. Use {{variable}} tokens (see Variables list).', ar: 'محتوى القالب. استخدم متغيرات {{variable}} (انظر قائمة المتغيرات).' } },
    },
    {
      name: 'variables',
      type: 'array',
      label: labels['notification-templates'].fields.variables,
      admin: { description: { en: 'Document the {{tokens}} this template supports. Shown as a reference when editing/previewing.', ar: 'وثّق المتغيرات {{tokens}} التي يدعمها هذا القالب. تظهر كمرجع عند التحرير/المعاينة.' } },
      fields: [
        {
          name: 'token',
          type: 'text',
          required: true,
          label: labels['notification-templates'].fields.token,
          admin: { placeholder: 'customerName' },
        },
        {
          name: 'description',
          type: 'text',
          label: labels['notification-templates'].fields.description,
        },
      ],
    },
    {
      name: 'sampleData',
      type: 'json',
      label: labels['notification-templates'].fields.sampleData,
      admin: {
        description: { en: 'JSON object of sample values used to preview token substitution, e.g. {"customerName":"Ajin","propertyTitle":"Marina Heights"}.', ar: 'كائن JSON بقيم عينة لمعاينة استبدال المتغيرات، مثل: {"customerName":"Ajin","propertyTitle":"Marina Heights"}.' },
      },
    },
  ],
}
