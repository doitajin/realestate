import type { CollectionConfig } from 'payload'
import {
  crmWrite,
  deleteSuperAdminOnly,
  fieldInternalOnly,
  fieldWriteAdminOrAgent,
  fieldAdminOnly,
  isAuthenticated,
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
    create: isAuthenticated,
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
          label: labels['enquiries'].tabs.enquiry,
          fields: [
            {
              type: 'collapsible',
              label: labels['enquiries'].tabs.leadSource,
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
                        { label: labels['enquiries'].fields['email'], value: 'email' },
                        { label: labels['enquiries'].fields['phone'], value: 'phone' },
                        { label: labels['enquiries'].fields['whatsapp'], value: 'whatsapp' },
                      ],
                      defaultValue: 'email',
                    },
                  ],
                },
              ],
            },
            {
              type: 'collapsible',
              label: labels['enquiries'].tabs.propertyProjectMessage,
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
                        { label: labels['enquiries'].fields['generalInquiry'], value: 'general' },
                        { label: labels['enquiries'].fields['brochureDownload'], value: 'brochure_download' },
                        { label: labels['enquiries'].fields['siteVisitTour'], value: 'site_visit' },
                        { label: labels['enquiries'].fields['investmentConsultation'], value: 'investment_consultation' },
                      ],
                      defaultValue: 'general',
                      admin: { width: '50%' },
                    },
                    {
                      name: 'unitInterest',
                      type: 'select',
                      label: labels['enquiries'].fields.unitInterest,
                      options: [
                        { label: labels['enquiries'].fields['anyAllLayouts'], value: 'any' },
                        { label: labels['enquiries'].fields['1Bedroom'], value: '1bed' },
                        { label: labels['enquiries'].fields['2Bedrooms'], value: '2bed' },
                        { label: labels['enquiries'].fields['3BedroomsPenthouse'], value: '3bed+' },
                        { label: labels['enquiries'].fields['villaTownhouse'], value: 'villa' },
                        { label: labels['enquiries'].fields['fullFloorInvestorPackage'], value: 'investment' },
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
          label: labels['enquiries'].tabs.assignmentStatus,
          fields: [
            {
              type: 'collapsible',
              label: labels['enquiries'].tabs.assignment,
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
              label: labels['enquiries'].tabs.statusPriority,
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'status',
                      type: 'select',
                      label: labels['enquiries'].fields.status,
                      options: [
                        { label: labels['enquiries'].fields['new'], value: 'new' },
                        { label: labels['enquiries'].fields['contacted'], value: 'contacted' },
                        { label: labels['enquiries'].fields['qualified'], value: 'qualified' },
                        { label: labels['enquiries'].fields['viewingRequested'], value: 'viewing_requested' },
                        { label: labels['enquiries'].fields['viewingScheduled'], value: 'viewing_scheduled' },
                        { label: labels['enquiries'].fields['negotiating'], value: 'negotiating' },
                        { label: labels['enquiries'].fields['converted'], value: 'converted' },
                        { label: labels['enquiries'].fields['lost'], value: 'lost' },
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
                        { label: labels['enquiries'].fields['low'], value: 'low' },
                        { label: labels['enquiries'].fields['normal'], value: 'normal' },
                        { label: labels['enquiries'].fields['high'], value: 'high' },
                        { label: labels['enquiries'].fields['urgent'], value: 'urgent' },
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
          label: labels['enquiries'].tabs.internal,
          fields: [
            {
              type: 'collapsible',
              label: labels['enquiries'].tabs.systemNotes,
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



