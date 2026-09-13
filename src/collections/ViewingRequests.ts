import type { CollectionConfig } from 'payload'
import {
  crmWrite,
  isAuthenticated,
  deleteSuperAdminOnly,
  fieldInternalOnly,
  fieldAdminOnly,
  fieldWriteAdminOrAgent,
} from '@/access'
import { collections as labels, t } from '@/i18n'
import { notifyUser } from '@/lib/notify'
import {
  formatNotificationDate,
  resolvePropertyTitle,
  resolveUserName,
} from '@/lib/notifyContext'
import { setViewingReference } from '@/hooks/crm.hooks'

// Notify the assigned agent when a brand-new viewing request is created.
// Skips updates (previousDoc present) so agents aren't spammed on status changes.
const notifyAgentOnNewRequest = async ({ doc, previousDoc, req }: any) => {
  if (previousDoc?.id) return doc
  const raw = (doc as any).assignedAgent
  const agentId = raw && typeof raw === 'object' ? raw.id : raw
  if (!agentId) return doc
  const agent = await req.payload
    .findByID({ collection: 'users', id: Number(agentId), depth: 0, overrideAccess: true })
    .catch(() => null)
  const lang: 'en' | 'ar' = (agent as any)?.preferredLanguage === 'ar' ? 'ar' : 'en'
  // Values for the `viewing_request_received` template.
  const [customerName, propertyTitle] = await Promise.all([
    resolveUserName(req.payload, (doc as any).customer),
    resolvePropertyTitle(req.payload, (doc as any).property),
  ])
  // In-app + external channels (email/whatsapp/sms) — env-gated, never throws.
  await notifyUser({
    payload: req.payload,
    userId: Number(agentId),
    title: t('notification.newViewingRequestTitle', lang),
    message: {
      en: t('notification.newViewingRequestBody', 'en'),
      ar: t('notification.newViewingRequestBody', 'ar'),
    },
    type: 'viewing',
    link: '/dashboard/agent',
    email: (agent as any)?.email,
    phone: (agent as any)?.phone,
    templateKey: 'viewing_request_received',
    templateData: {
      customerName,
      propertyTitle,
      requestedDate: formatNotificationDate((doc as any).requestedDate),
    },
  })
  return doc
}

// Notify the customer when a viewing is marked completed, prompting them to leave a review.
const notifyCustomerOnCompletedViewing = async ({ doc, previousDoc, req }: any) => {
  if (!previousDoc?.id) return doc
  const prevStatus = (previousDoc as any).status
  const nextStatus = (doc as any).status
  if (prevStatus === 'completed' || nextStatus !== 'completed') return doc

  const rawCustomer = (doc as any).customer
  const customerId = rawCustomer && typeof rawCustomer === 'object' ? rawCustomer.id : rawCustomer
  if (!customerId) return doc

  const customer = await req.payload
    .findByID({ collection: 'users', id: Number(customerId), depth: 0, overrideAccess: true })
    .catch(() => null)
  const lang: 'en' | 'ar' = (customer as any)?.preferredLanguage === 'ar' ? 'ar' : 'en'

  const rawProperty = (doc as any).property
  const propertyId = rawProperty && typeof rawProperty === 'object' ? rawProperty.id : rawProperty
  const reviewLink = propertyId ? `/properties/${propertyId}#reviews` : '/dashboard/customer'
  const propertyTitle = await resolvePropertyTitle(req.payload, rawProperty)

  await notifyUser({
    payload: req.payload,
    userId: Number(customerId),
    title: t('notification.rateExperienceTitle', lang),
    message: {
      en: t('notification.rateExperienceBody', 'en'),
      ar: t('notification.rateExperienceBody', 'ar'),
    },
    type: 'viewing',
    link: reviewLink,
    email: (customer as any)?.email,
    phone: (customer as any)?.phone,
    templateKey: 'viewing_completed',
    templateData: { propertyTitle },
  })
  return doc
}

export const ViewingRequests: CollectionConfig = {
  slug: 'viewing-requests',
  labels: { singular: { en: labels["viewing-requests"].labels.singular.en, ar: labels["viewing-requests"].labels.singular.ar }, plural: { en: labels["viewing-requests"].labels.plural.en, ar: labels["viewing-requests"].labels.plural.ar } },
  admin: {
    useAsTitle: 'id',
    group: labels['viewing-requests'].group,
    defaultColumns: ['customer', 'property', 'requestedDate', 'status', 'assignedAgent'],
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
      setViewingReference,
    ],
    afterChange: [notifyAgentOnNewRequest, notifyCustomerOnCompletedViewing],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: labels['viewing-requests'].tabs.request,
          fields: [
            { name: 'customer', type: 'relationship', relationTo: 'users', required: true, access: { create: fieldWriteAdminOrAgent, update: fieldAdminOnly }, admin: { readOnly: true }, label: labels['viewing-requests'].fields.customer },
            {
              type: 'row',
              fields: [
                { name: 'lead', type: 'relationship', relationTo: 'enquiries', index: true, admin: { width: '50%' }, label: labels['viewing-requests'].fields.lead },
                { name: 'property', type: 'relationship', relationTo: 'properties', required: true, index: true, admin: { width: '50%' }, label: labels['viewing-requests'].fields.property,
                  filterOptions: ({ req }) => {
                    const user = req.user
                    if (!user) return true
                    if (user.role === 'super_admin' || user.role === 'admin') return true
                    if (user.role === 'agent') return { assignedAgent: { equals: user.id } }
                    return true
                  }
                },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'assignedAgent', type: 'relationship', relationTo: 'users', access: { update: fieldWriteAdminOrAgent }, index: true, filterOptions: { role: { equals: 'agent' } }, admin: { width: '50%' }, label: labels['viewing-requests'].fields.assignedAgent },
                { name: 'requestedDate', type: 'date', required: true, index: true, admin: { width: '50%' }, label: labels['viewing-requests'].fields.requestedDate },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'status', type: 'select',
                  label: labels['viewing-requests'].fields.status,
                  options: [
                    { label: labels['viewing-requests'].fields['requested'], value: 'requested' },
                    { label: labels['viewing-requests'].fields['pendingConfirmation'], value: 'pending_confirmation' },
                    { label: labels['viewing-requests'].fields['confirmed'], value: 'confirmed' },
                    { label: labels['viewing-requests'].fields['rescheduled'], value: 'rescheduled' },
                    { label: labels['viewing-requests'].fields['cancelled'], value: 'cancelled' },
                    { label: labels['viewing-requests'].fields['completed'], value: 'completed' },
                    { label: labels['viewing-requests'].fields['noShow'], value: 'no_show' },
                  ],
                  defaultValue: 'requested',
                  required: true,
                  index: true,
                  admin: { width: '50%' } },
              ],
            },
          ],
        },
        {
          label: labels['viewing-requests'].tabs.customer,
          fields: [
            { name: 'customerNotes', type: 'textarea', localized: true, label: labels['viewing-requests'].fields.customerNotes },
            {
              type: 'row',
              fields: [
                { name: 'interestLevel', type: 'select',
                  label: labels['viewing-requests'].fields.interestLevel,
                  options: [
                    { label: labels['viewing-requests'].fields['veryInterested'], value: 'very_interested' },
                    { label: labels['viewing-requests'].fields['interested'], value: 'interested' },
                    { label: labels['viewing-requests'].fields['maybe'], value: 'maybe' },
                    { label: labels['viewing-requests'].fields['notInterested'], value: 'not_interested' },
                  ],
                  admin: { width: '50%' } },
                { name: 'nextAction', type: 'text', localized: true, admin: { width: "50%" }, label: labels['viewing-requests'].fields.nextAction },
              ],
            },
          ],
        },
        {
          label: labels['viewing-requests'].tabs.internal,
          fields: [
            { name: 'reference', type: 'text', unique: true, admin: { readOnly: true }, access: { update: fieldInternalOnly }, label: labels['viewing-requests'].fields.reference },
            { name: 'customerFeedback', type: 'textarea', access: { read: fieldInternalOnly, update: fieldInternalOnly }, localized: true, label: labels['viewing-requests'].fields.customerFeedback },
            { name: 'internalNotes', type: 'textarea', access: { read: fieldInternalOnly, update: fieldInternalOnly }, localized: true, label: labels['viewing-requests'].fields.internalNotes },
          ],
        },
      ],
    },
  ],
}



