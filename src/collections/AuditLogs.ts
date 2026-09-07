import type { CollectionConfig } from 'payload'
import { collections as labels } from '@/i18n'

export const AuditLogs: CollectionConfig = {
  slug: 'audit-logs',
  labels: { singular: { en: labels["audit-logs"].labels.singular.en, ar: labels["audit-logs"].labels.singular.ar }, plural: { en: labels["audit-logs"].labels.plural.en, ar: labels["audit-logs"].labels.plural.ar } },
  admin: {
    useAsTitle: 'action',
    group: labels['audit-logs'].group,
    defaultColumns: ['action', 'actor', 'resource', 'resourceId', 'createdAt'],
    listSearchableFields: ['action', 'resource', 'resourceId'],
  },
  access: {
    read: ({ req: { user } }) =>
      !!user && (user.role === 'super_admin' || user.role === 'admin'),
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'actor', type: 'relationship', relationTo: 'users', index: true, admin: { width: '50%' }, label: labels['audit-logs'].fields.actor },
        { name: 'action', type: 'select',
          required: true,
          index: true,
          label: labels['audit-logs'].fields.action,
          options: [
            { label: { en: 'User Created', ar: 'تم إنشاء مستخدم' }, value: 'user_created' },
            { label: { en: 'User Suspended', ar: 'تم تعليق مستخدم' }, value: 'user_suspended' },
            { label: { en: 'User Reactivated', ar: 'تم إعادة تفعيل مستخدم' }, value: 'user_reactivated' },
            { label: { en: 'User Deleted', ar: 'تم حذف مستخدم' }, value: 'user_deleted' },
            { label: { en: 'Role Changed', ar: 'تم تغيير الدور' }, value: 'role_changed' },
            { label: { en: 'Role Created', ar: 'تم إنشاء دور' }, value: 'role_created' },
            { label: { en: 'Role Updated', ar: 'تم تحديث دور' }, value: 'role_updated' },
            { label: { en: 'Role Deleted', ar: 'تم حذف دور' }, value: 'role_deleted' },
            { label: { en: 'Permission Changed', ar: 'تم تغيير الصلاحية' }, value: 'permission_changed' },
            { label: { en: 'Property Published', ar: 'تم نشر عقار' }, value: 'property_published' },
            { label: { en: 'Property Archived', ar: 'تم أرشفة عقار' }, value: 'property_archived' },
            { label: { en: 'Price Changed', ar: 'تم تغيير السعر' }, value: 'price_changed' },
            { label: { en: 'Lead Assigned', ar: 'تم تعيين عميل محتمل' }, value: 'lead_assigned' },
            { label: { en: 'Lead Status Changed', ar: 'تم تغيير حالة العميل المحتمل' }, value: 'lead_status_changed' },
            { label: { en: 'Viewing Cancelled', ar: 'تم إلغاء معاينة' }, value: 'viewing_cancelled' },
            { label: { en: 'Settings Changed', ar: 'تم تغيير الإعدادات' }, value: 'settings_changed' },
            { label: { en: 'Review Pending', ar: 'تقييم قيد الانتظار' }, value: 'review_pending' },
            { label: { en: 'Review Approved', ar: 'تم اعتماد تقييم' }, value: 'review_approved' },
            { label: { en: 'Review Rejected', ar: 'تم رفض تقييم' }, value: 'review_rejected' },
            { label: { en: 'Review Flagged', ar: 'تم تعليم تقييم' }, value: 'review_flagged' },
          ],
          admin: { width: '50%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'resource', type: 'text', index: true, admin: { width: '50%' }, label: labels['audit-logs'].fields.resource },
        { name: 'resourceId', type: 'text', index: true, admin: { width: '50%' }, label: labels['audit-logs'].fields.resourceId },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'oldValue', type: 'json', label: labels['audit-logs'].fields.oldValue, admin: { width: '50%' } },
        { name: 'newValue', type: 'json', label: labels['audit-logs'].fields.newValue, admin: { width: '50%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'ip', type: 'text', admin: { width: '50%' }, label: labels['audit-logs'].fields.ip },
        { name: 'userAgent', type: 'text', admin: { width: '50%' }, label: labels['audit-logs'].fields.userAgent },
      ],
    },
  ],
}
