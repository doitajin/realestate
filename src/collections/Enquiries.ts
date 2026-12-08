import type { CollectionConfig } from 'payload'
import {
  crmWrite,
  deleteSuperAdminOnly,
  fieldInternalOnly,
  fieldWriteAdminOrAgent,
  fieldAdminOnly,
  isAuthenticated,
} from '@/access'
import { collections as labels, tBoth } from '@/i18n'
import { notifyUser } from '@/lib/notify'
import {
  localizedEnquiryType,
  resolvePropertyTitles,
} from '@/lib/notifyContext'
import { localizedValue } from '@/lib/savedSearch'
import { setEnquiryReference } from '@/hooks/crm.hooks'

// Notify the assigned agent when a brand-new lead/enquiry is created.
// Skips updates (previousDoc present) so agents aren't spammed on status changes.
// When the lead has NO assigned agent, admins are notified instead (spec §56)
// so unassigned leads are never invisible.
const notifyAgentOnNewLead = async ({ doc, previousDoc, req }: any) => {
  if (previousDoc?.id) return doc
  const raw = (doc as any).assignedAgent
  const agentId = raw && typeof raw === 'object' ? raw.id : raw
  const propertyTitle = await resolvePropertyTitles(req.payload, (doc as any).property)
  const enquiryType = localizedEnquiryType((doc as any).enquiryType)
  const isDuplicate = Boolean((doc as any).duplicateOf)

  // `substituteTokens` deliberately leaves an unresolved `{{token}}` verbatim, so
  // an empty value here ships the literal text `{{customerName}}` to the agent.
  // An authenticated enquiry has no `guestName` — the customer is a user record —
  // so fall back to the account. The route guarantees one of the two exists: a
  // guest must supply a name, and a signed-in user always has an email.
  const customerRelation = (doc as any).customer
  const customerId =
    customerRelation && typeof customerRelation === 'object' ? customerRelation.id : customerRelation
  const customerName =
    localizedValue((doc as any).guestName) ||
    (customerId
      ? await req.payload
          .findByID({ collection: 'users', id: Number(customerId), depth: 0, overrideAccess: true, req })
          .then((u: any) => (typeof u?.name === 'string' && u.name) || u?.email)
          .catch(() => undefined)
      : undefined) ||
    ''

  if (agentId) {
    const agent = await req.payload
      .findByID({ collection: 'users', id: Number(agentId), depth: 0, overrideAccess: true })
      .catch(() => null)
    // Values for the `enquiry_received` template; best-effort so a missing
    // property never blocks the notification.
    // In-app + external channels (email/whatsapp/sms) — env-gated, never throws.
    // Copy is stored per-locale rather than pre-picked from the agent's
    // `preferredLanguage`, so the reader's own locale is used at render time.
    await notifyUser({
      payload: req.payload,
      req,
      userId: Number(agentId),
      title: tBoth(isDuplicate ? 'notification.duplicateLeadTitle' : 'notification.newLeadTitle'),
      message: tBoth(isDuplicate ? 'notification.duplicateLeadBody' : 'notification.newLeadBody'),
      type: 'lead',
      link: '/dashboard/agent',
      email: (agent as any)?.email,
      phone: (agent as any)?.phone,
      templateKey: 'enquiry_received',
      templateData: {
        customerName,
        propertyTitle,
        enquiryType,
      },
    })
    return doc
  }

  // No assigned agent — put the lead on the admins' radar (spec §56).
  const admins = await req.payload
    .find({
      collection: 'users',
      where: { and: [{ role: { in: ['admin', 'super_admin'] } }, { status: { equals: 'active' } }] },
      limit: 10,
      depth: 0,
      overrideAccess: true,
    })
    .catch(() => ({ docs: [] as any[] }))
  for (const admin of admins.docs) {
    await notifyUser({
      payload: req.payload,
      req,
      userId: Number(admin.id),
      title: tBoth('notification.unassignedLeadTitle'),
      message: tBoth('notification.unassignedLeadBody'),
      type: 'lead',
      link: '/dashboard/agent/leads',
      email: (admin as any)?.email,
      templateKey: 'enquiry_received',
      templateData: {
        customerName,
        propertyTitle,
        enquiryType,
      },
    })
  }
  return doc
}

/* ---------------- Lead pipeline outcome stamps + duplicates ---------------- */

// Stamp the timestamp fields when the pipeline reaches a terminal status
// (spec §60/§63). Stamps only on the transition itself so a later edit of an
// unrelated field never moves the date.
const stampOutcomeFields = ({ data, previousDoc }: any) => {
  const prev = previousDoc?.status
  if (data.status === 'lost' && prev !== 'lost' && !data.lostAt) {
    data.lostAt = new Date().toISOString()
  }
  if (data.status === 'converted' && prev !== 'converted' && !data.convertedAt) {
    data.convertedAt = new Date().toISOString()
  }
  return data
}

// Duplicate-enquiry detection (spec §46-49): same contact asking about the same
// property/project within the window is linked to the original lead instead of
// becoming an orphan repeat.
const DUPLICATE_WINDOW_DAYS = 30
const detectDuplicateEnquiry = async ({ data, req, operation }: any) => {
  if (operation !== 'create') return data
  const contact: any[] = []
  if (data.guestEmail) contact.push({ guestEmail: { equals: data.guestEmail } })
  if (data.customer) {
    contact.push({ customer: { equals: typeof data.customer === 'object' ? data.customer.id : data.customer } })
  }
  if (!contact.length) return data

  const target: any[] = []
  if (data.property) target.push({ property: { equals: typeof data.property === 'object' ? data.property.id : data.property } })
  if (data.project) target.push({ project: { equals: typeof data.project === 'object' ? data.project.id : data.project } })

  const since = new Date(Date.now() - DUPLICATE_WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString()
  const where: any = {
    and: [{ or: contact }, { createdAt: { greater_than_equal: since } }, ...(target.length ? [{ or: target }] : [])],
  }
  const { docs } = await req.payload
    .find({ collection: 'enquiries', where, sort: '-createdAt', limit: 1, depth: 0, overrideAccess: true })
    .catch(() => ({ docs: [] as any[] }))
  if (docs[0]) data.duplicateOf = docs[0].id
  return data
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
      detectDuplicateEnquiry,
      stampOutcomeFields,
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
                // Deliberately NOT localized: this is free text the *customer*
                // typed, not CMS copy. Localizing it was wrong in both directions —
                // an Arabic submission left the `en` row empty, so the default
                // locale rendered blank. See migrations/20260924_140000_unlocalize_identity_fields.ts.
                { name: 'message', type: 'textarea', required: true, label: labels['enquiries'].fields.message },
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
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'lostReason',
                      type: 'select',
                      label: labels['enquiries'].fields.lostReason,
                      options: [
                        { label: labels['enquiries'].fields['reasonPrice'], value: 'price' },
                        { label: labels['enquiries'].fields['reasonFinancing'], value: 'financing' },
                        { label: labels['enquiries'].fields['reasonBoughtElsewhere'], value: 'bought_elsewhere' },
                        { label: labels['enquiries'].fields['reasonRentedElsewhere'], value: 'rented_elsewhere' },
                        { label: labels['enquiries'].fields['reasonUnresponsive'], value: 'unresponsive' },
                        { label: labels['enquiries'].fields['reasonOther'], value: 'other' },
                      ],
                      admin: {
                        width: '50%',
                        condition: (data: { status?: string }) => data?.status === 'lost',
                      },
                    },
                    {
                      name: 'lostAt',
                      type: 'date',
                      label: labels['enquiries'].fields.lostAt,
                      admin: {
                        readOnly: true,
                        width: '50%',
                        date: { pickerAppearance: 'dayAndTime' },
                        condition: (data: { status?: string }) => data?.status === 'lost',
                      },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'convertedAt',
                      type: 'date',
                      label: labels['enquiries'].fields.convertedAt,
                      admin: {
                        readOnly: true,
                        width: '50%',
                        date: { pickerAppearance: 'dayAndTime' },
                        condition: (data: { status?: string }) => data?.status === 'converted',
                      },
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
                { name: 'duplicateOf', type: 'relationship', relationTo: 'enquiries', admin: { readOnly: true }, access: { update: fieldInternalOnly }, label: labels['enquiries'].fields.duplicateOf },
              ],
            },
          ],
        },
      ],
    },
  ],
}



