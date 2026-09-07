import type { CollectionConfig } from 'payload'
import {
  crmWrite,
  deleteSuperAdminOnly,
  fieldInternalOnly,
  fieldWriteAdminOrAgent,
} from '@/access'
import { collections as labels } from '@/i18n'

export const Enquiries: CollectionConfig = {
  slug: 'enquiries',
  labels: { singular: { en: labels["enquiries"].labels.singular.en, ar: labels["enquiries"].labels.singular.ar }, plural: { en: labels["enquiries"].labels.plural.en, ar: labels["enquiries"].labels.plural.ar } },
  admin: {
    useAsTitle: 'id',
    group: labels['enquiries'].group,
    defaultColumns: ['customer', 'property', 'status', 'assignedAgent', 'createdAt'],
  },
  access: {
    read: ({ req: { user } }) => {
      if (!user) return false
      if (user.role === 'super_admin' || user.role === 'admin') return true
      if (user.role === 'agent') {
        return {
          or: [
            { assignedAgent: { equals: user.id } },
            { customer: { equals: user.id } },
          ],
        } as any
      }
      return { customer: { equals: user.id } }
    },
    create: () => true,
    update: crmWrite('customer'),
    delete: deleteSuperAdminOnly,
  },
  hooks: {
    beforeChange: [
      ({ req, data }) => {
        if (req.user && !data.customer) data.customer = req.user.id
        return data
      },
    ],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: { en: 'Enquiry', ar: 'الاستفسار' },
          fields: [
            {
              type: 'collapsible',
              label: { en: 'Lead Source', ar: 'مصدر العميل المحتمل' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'guestName', type: 'text', localized: true, label: labels['enquiries'].fields.guestName },
                    { name: 'guestEmail', type: 'email', label: labels['enquiries'].fields.guestEmail },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'guestPhone', type: 'text', localized: true, label: labels['enquiries'].fields.guestPhone },
                    {
                      name: 'preferredContactMethod',
                      type: 'select',
                      label: labels['enquiries'].fields.preferredContactMethod,
                      options: [
                        { label: { en: 'Email', ar: 'بريد إلكتروني' }, value: 'email' },
                        { label: { en: 'Phone', ar: 'هاتف' }, value: 'phone' },
                        { label: { en: 'WhatsApp', ar: 'واتساب' }, value: 'whatsapp' },
                      ],
                      defaultValue: 'email',
                    },
                  ],
                },
              ],
            },
            {
              type: 'collapsible',
              label: { en: 'Property, Project & Message', ar: 'العقار والمشروع والرسالة' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'property', type: 'relationship', relationTo: 'properties', index: true, admin: { width: '50%' }, label: labels['enquiries'].fields.property,
                      filterOptions: ({ req }) => {
                        const user = req.user
                        if (!user) return true
                        if (user.role === 'super_admin' || user.role === 'admin') return true
                        if (user.role === 'agent') return { assignedAgent: { equals: user.id } }
                        return true
                      } },
                    { name: 'project', type: 'relationship', relationTo: 'projects', index: true, admin: { width: '50%' }, label: labels['enquiries'].fields.project },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'enquiryType',
                      type: 'select',
                      label: labels['enquiries'].fields.enquiryType,
                      options: [
                        { label: { en: 'General Inquiry', ar: 'استفسار عام' }, value: 'general' },
                        { label: { en: 'Brochure Download', ar: 'تحميل الكتيب' }, value: 'brochure_download' },
                        { label: { en: 'Site Visit / Tour', ar: 'زيارة الموقع / جولة' }, value: 'site_visit' },
                        { label: { en: 'Investment Consultation', ar: 'استشارة استثمارية' }, value: 'investment_consultation' },
                      ],
                      defaultValue: 'general',
                      admin: { width: '50%' },
                    },
                    {
                      name: 'unitInterest',
                      type: 'select',
                      label: labels['enquiries'].fields.unitInterest,
                      options: [
                        { label: { en: 'Any / All Layouts', ar: 'أي / جميع التصاميم' }, value: 'any' },
                        { label: { en: '1 Bedroom', ar: 'غرفة نوم واحدة' }, value: '1bed' },
                        { label: { en: '2 Bedrooms', ar: 'غرفتا نوم' }, value: '2bed' },
                        { label: { en: '3+ Bedrooms / Penthouse', ar: '3+ غرف نوم / بنتهاوس' }, value: '3bed+' },
                        { label: { en: 'Villa / Townhouse', ar: 'فيلا / تاون هاوس' }, value: 'villa' },
                        { label: { en: 'Full Floor / Investor Package', ar: 'طابق كامل / حزمة مستثمر' }, value: 'investment' },
                      ],
                      defaultValue: 'any',
                      admin: { width: '50%' },
                    },
                  ],
                },
                { name: 'message', type: 'textarea', required: true, localized: true, label: labels['enquiries'].fields.message },
              ],
            },
          ],
        },
        {
          label: { en: 'Assignment & Status', ar: 'التعيين والحالة' },
          fields: [
            {
              type: 'collapsible',
              label: { en: 'Assignment', ar: 'التعيين' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'customer', type: 'relationship', relationTo: 'users', admin: { readOnly: true }, label: labels['enquiries'].fields.customer },
                    { name: 'assignedAgent', type: 'relationship', relationTo: 'users', index: true, filterOptions: { role: { equals: 'agent' } }, label: labels['enquiries'].fields.assignedAgent },
                  ],
                },
              ],
            },
            {
              type: 'collapsible',
              label: { en: 'Status & Priority', ar: 'الحالة والأولوية' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'status',
                      type: 'select',
                      label: labels['enquiries'].fields.status,
                      options: [
                        { label: { en: 'New', ar: 'جديد' }, value: 'new' },
                        { label: { en: 'Contacted', ar: 'تم التواصل' }, value: 'contacted' },
                        { label: { en: 'Qualified', ar: 'مؤهل' }, value: 'qualified' },
                        { label: { en: 'Viewing Requested', ar: 'طلب معاينة' }, value: 'viewing_requested' },
                        { label: { en: 'Viewing Scheduled', ar: 'تم جدولة المعاينة' }, value: 'viewing_scheduled' },
                        { label: { en: 'Negotiating', ar: 'قيد التفاوض' }, value: 'negotiating' },
                        { label: { en: 'Converted', ar: 'تم التحويل' }, value: 'converted' },
                        { label: { en: 'Lost', ar: 'فائت' }, value: 'lost' },
                      ],
                      defaultValue: 'new',
                      required: true,
                      index: true,
                      access: { update: fieldWriteAdminOrAgent },
                    },
                    {
                      name: 'priority',
                      type: 'select',
                      label: labels['enquiries'].fields.priority,
                      options: [
                        { label: { en: 'Low', ar: 'منخفضة' }, value: 'low' },
                        { label: { en: 'Normal', ar: 'عادية' }, value: 'normal' },
                        { label: { en: 'High', ar: 'عالية' }, value: 'high' },
                        { label: { en: 'Urgent', ar: 'عاجلة' }, value: 'urgent' },
                      ],
                      defaultValue: 'normal',
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: { en: 'Internal', ar: 'داخلي' },
          fields: [
            {
              type: 'collapsible',
              label: { en: 'System & Notes', ar: 'النظام والملاحظات' },
              fields: [
                { name: 'reference', type: 'text', unique: true, admin: { readOnly: true }, access: { update: fieldInternalOnly }, label: labels['enquiries'].fields.reference },
                { name: 'internalNotes', type: 'textarea', access: { read: fieldInternalOnly, update: fieldInternalOnly }, localized: true, label: labels['enquiries'].fields.internalNotes },
              ],
            },
          ],
        },
      ],
    },
  ],
}




