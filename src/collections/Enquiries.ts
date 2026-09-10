import type { CollectionConfig } from 'payload'
import {
  crmWrite,
  deleteSuperAdminOnly,
  fieldInternalOnly,
  fieldWriteAdminOrAgent,
  fieldAdminOnly,
} from '@/access'
import { collections as labels, t } from '@/i18n'
import { notifyUser } from '@/lib/notify'
import { resolvePropertyTitle } from '@/lib/notifyContext'
import { localizedValue } from '@/lib/savedSearch'
import { setEnquiryReference } from '@/hooks/crm.hooks'

// Notify the assigned agent when a brand-new lead/enquiry is created.
// Skips updates (previousDoc present) so agents aren't spammed on status changes.
const notifyAgentOnNewLead = async ({ doc, previousDoc, req }: any) => {
  if (previousDoc?.id) return doc
  const raw = (doc as any).assignedAgent
  const agentId = raw && typeof raw === 'object' ? raw.id : raw
  if (!agentId) return doc
  const agent = await req.payload
    .findByID({ collection: 'users', id: Number(agentId), depth: 0, overrideAccess: true })
    .catch(() => null)
  const lang: 'en' | 'ar' = (agent as any)?.preferredLanguage === 'ar' ? 'ar' : 'en'
  // Values for the `enquiry_received` template; best-effort so a missing
  // property never blocks the notification.
  const propertyTitle = await resolvePropertyTitle(req.payload, (doc as any).property)
  // In-app + external channels (email/whatsapp/sms) — env-gated, never throws.
  await notifyUser({
    payload: req.payload,
    userId: Number(agentId),
    title: t('notification.newLeadTitle', lang),
    message: {
      en: t('notification.newLeadBody', 'en'),
      ar: t('notification.newLeadBody', 'ar'),
    },
    type: 'lead',
    link: '/dashboard/agent',
    email: (agent as any)?.email,
    phone: (agent as any)?.phone,
    templateKey: 'enquiry_received',
    templateData: {
      customerName: localizedValue((doc as any).guestName) ?? '',
      propertyTitle,
      enquiryType: (doc as any).enquiryType ?? '',
    },
  })
  return doc
}

export const Enquiries: CollectionConfig = {
  slug: 'enquiries',
  labels: { singular: { en: labels["enquiries"].labels.singular.en, ar: labels["enquiries"].labels.singular.ar }, plural: { en: labels["enquiries"].labels.plural.en, ar: labels["enquiries"].labels.plural.ar } },
  admin: {
    useAsTitle: 'id',
    group: labels['enquiries'].group,
    defaultColumns: ['customer', 'property', 'status', 'assignedAgent', 'createdAt'],
    components: {
      afterList: [
        {
          path: '@/components/admin/CollectionStatusChart#CollectionStatusChart',
          clientProps: { fieldName: 'status' },
        },
      ],
    },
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
      ({ req, data, operation }) => {
        if (operation === 'create' && req.user && data.customer === undefined) {
          data.customer = req.user.id
        }
        return data
      },
      setEnquiryReference,
    ],
    afterChange: [notifyAgentOnNewLead],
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
                    { name: 'customer', type: 'relationship', relationTo: 'users', access: { create: fieldWriteAdminOrAgent, update: fieldAdminOnly }, admin: { readOnly: true }, label: labels['enquiries'].fields.customer },
                    { name: 'assignedAgent', type: 'relationship', relationTo: 'users', access: { update: fieldWriteAdminOrAgent }, index: true, filterOptions: { role: { equals: 'agent' } }, label: labels['enquiries'].fields.assignedAgent },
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
          // Oman PDPL Art. 5: consent must be verifiable, so the exact notice
          // version and timestamp are stored next to the enquiry itself.
          label: labels['enquiries'].tabs['consent'],
          fields: [
            {
              type: 'collapsible',
              label: labels['enquiries'].fields['consentSection'],
              admin: {
                description:
                  labels['enquiries'].descriptions[
                    'consentSection.verifiable-proof-of-consent-required-by'
                  ],
              },
              fields: [
                {
                  name: 'consent',
                  type: 'group',
                  label: labels['enquiries'].fields['consent'],
                  fields: [
                    {
                      type: 'row',
                      fields: [
                        {
                          name: 'privacyAccepted',
                          type: 'checkbox',
                          defaultValue: false,
                          admin: { width: '25%' },
                          label: labels['enquiries'].fields['consent.privacyAccepted'],
                        },
                        {
                          name: 'shareWithPartners',
                          type: 'checkbox',
                          defaultValue: false,
                          admin: { width: '25%' },
                          label: labels['enquiries'].fields['consent.shareWithPartners'],
                        },
                        {
                          name: 'marketingOptIn',
                          type: 'checkbox',
                          defaultValue: false,
                          admin: { width: '25%' },
                          label: labels['enquiries'].fields['consent.marketingOptIn'],
                        },
                        {
                          name: 'aiProcessingAccepted',
                          type: 'checkbox',
                          defaultValue: false,
                          admin: { width: '25%' },
                          label: labels['enquiries'].fields['consent.aiProcessingAccepted'],
                        },
                      ],
                    },
                    {
                      type: 'row',
                      fields: [
                        {
                          name: 'policyVersion',
                          type: 'text',
                          admin: { width: '50%', readOnly: true },
                          label: labels['enquiries'].fields['consent.policyVersion'],
                        },
                        {
                          name: 'consentedAt',
                          type: 'date',
                          admin: { width: '50%', readOnly: true, date: { pickerAppearance: 'dayAndTime' } },
                          label: labels['enquiries'].fields['consent.consentedAt'],
                        },
                      ],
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



